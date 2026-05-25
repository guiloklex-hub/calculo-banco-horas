import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
    let db: "ok" | "fail" = "fail";
    try {
        await prisma.$queryRaw`SELECT 1`;
        db = "ok";
    } catch {
        db = "fail";
    }
    return NextResponse.json(
        {
            status: db === "ok" ? "ok" : "degraded",
            db,
            uptime: process.uptime(),
            timestamp: new Date().toISOString(),
        },
        { status: db === "ok" ? 200 : 503 },
    );
}
