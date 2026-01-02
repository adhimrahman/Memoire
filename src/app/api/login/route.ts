import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

const COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "pc_session";
const COOKIE_SECRET = process.env.SESSION_COOKIE_SECRET || "change-me";
const PASSWORD_HASH = process.env.MEMOIRE_APP_PASSWORD_HASH || "";

function signSession() {
    // sederhana: session string berbasis secret (bisa kamu tingkatkan ke JWT/HMAC)
    const now = Date.now().toString();
    return Buffer.from(`${now}.${COOKIE_SECRET}`).toString("base64");
}

export async function POST(req: Request) {
    console.log("PASSWORD_HASH from env:", `"${PASSWORD_HASH}"`);

    const { password } = await req.json().catch(() => ({}));

    if (!PASSWORD_HASH) {
        return NextResponse.json({ message: "Server belum dikonfigurasi" }, { status: 500 });
    }

    const ok = await bcrypt.compare(String(password || ""), PASSWORD_HASH);
    if (!ok) {
        return NextResponse.json({ message: "Password salah" }, { status: 401 });
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE_NAME, signSession(), {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30, // 30 hari
    });
    return res;
}