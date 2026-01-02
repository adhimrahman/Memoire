import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "pc_session";

export function middleware(req: NextRequest) {
    const { pathname } = req.nextUrl;

    // allow login & static assets
    if (
        pathname.startsWith("/login") ||
        pathname.startsWith("/api/login") ||
        pathname.startsWith("/_next") ||
        pathname.startsWith("/favicon.ico")
    ) {
        return NextResponse.next();
    }

    const session = req.cookies.get(COOKIE_NAME)?.value;
    if (!session) {
        const url = req.nextUrl.clone();
        url.pathname = "/login";
        return NextResponse.redirect(url);
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!_next/static|_next/image).*)"],
};