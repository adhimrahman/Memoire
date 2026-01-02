import { NextResponse } from "next/server";
import { getDb } from "@/lib/firebaseAdmin";

function toICSDate(iso: string) {
    // format UTC: YYYYMMDDTHHMMSSZ
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, "0");
    return (
        d.getUTCFullYear() +
        pad(d.getUTCMonth() + 1) +
        pad(d.getUTCDate()) +
        "T" +
        pad(d.getUTCHours()) +
        pad(d.getUTCMinutes()) +
        pad(d.getUTCSeconds()) +
        "Z"
    );
}

export async function GET(_: Request, { params }: { params: { id: string } }) {
    const db = getDb();
    const ref = db.collection("events").doc(params.id);
    const doc = await ref.get();
    if (!doc.exists) {
        return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    const data = doc.data() as any;
    const uid = `event-${params.id}@private-calendar`;
    const dtstamp = toICSDate(new Date().toISOString());
    const dtstart = toICSDate(data.startAt);
    const dtend = data.endAt ? toICSDate(data.endAt) : null;

    const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Private Calendar//ID",
        "CALSCALE:GREGORIAN",
        "BEGIN:VEVENT",
        `UID:${uid}`,
        `DTSTAMP:${dtstamp}`,
        `SUMMARY:${(data.title || "").replace(/\n/g, " ")}`,
        `DTSTART:${dtstart}`,
        ...(dtend ? [`DTEND:${dtend}`] : []),
        data.location ? `LOCATION:${String(data.location).replace(/\n/g, " ")}` : "",
        data.notes ? `DESCRIPTION:${String(data.notes).replace(/\n/g, "\\n")}` : "",
        "END:VEVENT",
        "END:VCALENDAR",
    ].filter(Boolean);

    const ics = lines.join("\r\n");
    return new NextResponse(ics, {
        headers: {
            "Content-Type": "text/calendar; charset=utf-8",
            "Content-Disposition": `attachment; filename="event-${params.id}.ics"`,
        },
    });
}