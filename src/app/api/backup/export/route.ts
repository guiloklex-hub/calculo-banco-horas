import { NextResponse } from "next/server";
import { exportarBackupAction } from "@/app/actions/backup";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
    const ip = getClientIp(req.headers);
    const rl = rateLimit(`backup-export:${ip}`, 3, 60_000);
    if (!rl.sucesso) {
        return NextResponse.json(
            { mensagem: "Muitas exportações. Aguarde um minuto." },
            { status: 429 },
        );
    }

    const r = await exportarBackupAction();
    if (!r.sucesso || !r.dado) {
        return NextResponse.json({ mensagem: r.mensagem ?? "Erro." }, { status: 500 });
    }

    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    return new NextResponse(JSON.stringify(r.dado, null, 2), {
        status: 200,
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Content-Disposition": `attachment; filename="banco-horas-backup-${stamp}.json"`,
            "Cache-Control": "no-store",
        },
    });
}
