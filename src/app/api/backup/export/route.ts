import { NextResponse } from "next/server";
import { exportarBackupAction } from "@/app/actions/backup";

export const dynamic = "force-dynamic";

export async function GET() {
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
