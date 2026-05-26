import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import pkg from "../../../../package.json";

export const dynamic = "force-dynamic";

interface HealthResponse {
    status: "ok" | "degraded";
    version: string;
    uptime: number;
    timestamp: string;
    db: { status: "ok" | "fail"; latencyMs: number | null };
    counts: { registros: number; lancamentos: number } | null;
    memory: { rss: number; heapUsed: number; heapTotal: number };
}

export async function GET() {
    const startedAt = Date.now();

    let dbLatencyMs: number | null = null;
    let dbStatus: "ok" | "fail" = "fail";
    let counts: HealthResponse["counts"] = null;

    try {
        const t0 = Date.now();
        await prisma.$queryRaw`SELECT 1`;
        dbLatencyMs = Date.now() - t0;
        dbStatus = "ok";

        const [registros, lancamentos] = await Promise.all([
            prisma.registroDia.count(),
            prisma.lancamentoSaldo.count(),
        ]);
        counts = { registros, lancamentos };
    } catch {
        // dbStatus já é "fail"
    }

    const mem = process.memoryUsage();
    const body: HealthResponse = {
        status: dbStatus === "ok" ? "ok" : "degraded",
        version: (pkg as { version: string }).version,
        uptime: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
        db: { status: dbStatus, latencyMs: dbLatencyMs },
        counts,
        memory: {
            rss: mem.rss,
            heapUsed: mem.heapUsed,
            heapTotal: mem.heapTotal,
        },
    };

    return NextResponse.json(body, {
        status: dbStatus === "ok" ? 200 : 503,
        headers: { "X-Response-Time": `${Date.now() - startedAt}ms` },
    });
}
