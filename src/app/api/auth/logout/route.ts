import { NextResponse } from "next/server";
import { registrarAudit } from "@/lib/audit";
import { limparCookieSessao } from "@/lib/auth";

export async function POST() {
    await limparCookieSessao();
    await registrarAudit({ acao: "LOGOUT", entidade: "Sessao" });
    return NextResponse.json({ sucesso: true });
}
