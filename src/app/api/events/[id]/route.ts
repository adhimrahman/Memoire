import { NextResponse } from "next/server";
import { getDb } from "@/lib/firebaseAdmin";

export const runtime = "nodejs";

type EventType = "event" | "birthday" | "anniv" | "date";

function pick(obj: any, keys: string[]) {
    const out: Record<string, any> = {};
    for (const k of keys) {
        if (obj?.[k] !== undefined) out[k] = obj[k];
    }
    return out;
}

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        if (!id) {
            return NextResponse.json({ message: "Missing id param" }, { status: 400 });
        }

        const db = getDb();
        const body = await req.json().catch(() => ({}));

        const allowed = pick(body, ["title", "startAt", "endAt", "location", "type", "notes"]);

        if (allowed.title !== undefined && String(allowed.title).trim() === "") {
            return NextResponse.json({ message: "Judul tidak boleh kosong" }, { status: 400 });
        }

        if (allowed.type !== undefined) {
            const t = String(allowed.type) as EventType;
            if (!["event", "birthday", "anniv", "date"].includes(t)) {
                return NextResponse.json({ message: "Type tidak valid" }, { status: 400 });
            }
        }

        if (Object.keys(allowed).length === 0) {
            return NextResponse.json({ message: "Tidak ada field untuk diupdate" }, { status: 400 });
        }

        const ref = db.collection("events").doc(id);
        const snap = await ref.get();

        if (!snap.exists) {
            return NextResponse.json({ message: "Event tidak ditemukan" }, { status: 404 });
        }

        await ref.update({
            ...allowed,
            updatedAt: new Date().toISOString(),
        });

        return NextResponse.json({ ok: true });
    } catch (err: any) {
        console.error("PATCH /api/events/[id] error:", err);
        return NextResponse.json(
            { message: "Internal Server Error", detail: String(err?.message || err) },
            { status: 500 }
        );
    }
}

export async function DELETE(
    _: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        if (!id) {
            return NextResponse.json({ message: "Missing id param" }, { status: 400 });
        }

        const db = getDb();
        const ref = db.collection("events").doc(id);

        const snap = await ref.get();
        if (!snap.exists) {
            return NextResponse.json({ message: "Event tidak ditemukan" }, { status: 404 });
        }

        await ref.delete();
        return NextResponse.json({ ok: true });
    } catch (err: any) {
        console.error("DELETE /api/events/[id] error:", err);
        return NextResponse.json(
            { message: "Internal Server Error", detail: String(err?.message || err) },
            { status: 500 }
        );
    }
}