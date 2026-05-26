import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { registrarAudit } from "@/lib/audit";
import { definirCookieSessao, emitirToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getRequestContext, rateLimit } from "@/lib/rate-limit";
import { zSetup } from "@/lib/zod-schemas";

const BCRYPT_COST = 12;

export async function POST(req: Request) {
    const { ip, userAgent } = getRequestContext(req.headers);
    const rl = rateLimit(`setup:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.sucesso) {
        return NextResponse.json({ mensagem: "Muitas tentativas." }, { status: 429 });
    }

    let body: unknown;
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ mensagem: "JSON inválido." }, { status: 400 });
    }

    const parsed = zSetup.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { mensagem: parsed.error.issues[0]?.message ?? "Dados inválidos." },
            { status: 400 },
        );
    }

    const config = await prisma.configuracoes.findUnique({ where: { id: "singleton" } });
    if (config?.senhaHash) {
        // Não diferenciar para reduzir enumeração de estado da instância.
        return NextResponse.json({ mensagem: "Operação não permitida." }, { status: 400 });
    }

    const hash = await bcrypt.hash(parsed.data.senha, BCRYPT_COST);

    if (!config) {
        await prisma.configuracoes.create({
            data: { id: "singleton", senhaHash: hash },
        });
    } else {
        await prisma.configuracoes.update({
            where: { id: "singleton" },
            data: { senhaHash: hash },
        });
    }

    // Garante o ajuste inicial caso o seed não tenha rodado
    const existeAjusteInicial = await prisma.lancamentoSaldo.findFirst({
        where: { tipo: "AJUSTE_INICIAL" },
    });
    if (!existeAjusteInicial) {
        const cfg = await prisma.configuracoes.findUnique({ where: { id: "singleton" } });
        const saldoInicial = cfg?.saldoInicialMin ?? 6000;
        await prisma.lancamentoSaldo.create({
            data: {
                ordem: 1,
                tipo: "AJUSTE_INICIAL",
                deltaMin: saldoInicial,
                saldoAposMin: saldoInicial,
                descricao: `Saldo inicial: +${saldoInicial} min`,
            },
        });
    }

    const token = await emitirToken();
    await definirCookieSessao(token);

    await registrarAudit({
        acao: "SETUP_INICIAL",
        entidade: "Configuracoes",
        entidadeId: "singleton",
        payload: { ip, userAgent },
    });

    return NextResponse.json({ sucesso: true });
}
