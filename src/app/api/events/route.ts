import { NextResponse } from "next/server";
import { getDb } from "@/lib/firebaseAdmin";

export async function GET() {
    const db = getDb();
    const snap = await db.collection("events").orderBy("startAt", "asc").get();

    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return NextResponse.json({ items });
}

export async function POST(req: Request) {
    const body = await req.json();
    const db = getDb();

    const doc = await db.collection("events").add({
        title: body.title ?? "",
        startAt: body.startAt, // ISO string
        endAt: body.endAt ?? null,
        location: body.location ?? "",
        type: body.type ?? "event", // event | birthday | anniv | date
        notes: body.notes ?? "",
        createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ id: doc.id });
}