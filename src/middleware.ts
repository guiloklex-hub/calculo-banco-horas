import { jwtVerify } from "jose";
import { type NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "bdh_session";

const PUBLIC_PATHS = ["/login", "/setup", "/api/auth/login", "/api/auth/setup", "/api/health"];
const STATIC_PREFIXES = ["/_next", "/icons", "/sw.js", "/manifest", "/favicon", "/robots.txt"];

async function temSessaoValida(token: string | undefined): Promise<boolean> {
    if (!token) return false;
    const secret = process.env.JWT_SECRET;
    if (!secret) return false;
    try {
        const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
            algorithms: ["HS256"],
        });
        return payload.sub === "user";
    } catch {
        return false;
    }
}

export async function middleware(req: NextRequest) {
    const { pathname } = req.nextUrl;

    if (STATIC_PREFIXES.some((p) => pathname.startsWith(p))) {
        return NextResponse.next();
    }

    if (PUBLIC_PATHS.includes(pathname)) {
        return NextResponse.next();
    }

    const tok = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const valido = await temSessaoValida(tok);

    if (!valido) {
        const url = req.nextUrl.clone();
        url.pathname = "/login";
        url.search = "";
        return NextResponse.redirect(url);
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
    runtime: "nodejs",
};
