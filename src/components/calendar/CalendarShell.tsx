"use client";
import { useRef } from "react";
import { useEffect, useMemo, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin, { DateClickArg } from "@fullcalendar/interaction";
import type { EventClickArg } from "@fullcalendar/core";
import type FullCalendarType from "@fullcalendar/react";

type EventType = "event" | "birthday" | "anniv" | "date";

type CalendarEvent = {
    id: string;
    title: string;
    startAt: string;
    endAt?: string | null;
    location?: string;
    type?: EventType;
    notes?: string;
};

type UiEvent = {
    id: string;
    title: string;
    start: string;
    end?: string;
    extendedProps: {
        location?: string;
        type?: EventType;
        notes?: string;
    };
};

function toLocalDateTimeInputValue(d: Date) {
    // untuk <input type="datetime-local" />
    const pad = (n: number) => String(n).padStart(2, "0");
    const yyyy = d.getFullYear();
    const mm = pad(d.getMonth() + 1);
    const dd = pad(d.getDate());
    const hh = pad(d.getHours());
    const mi = pad(d.getMinutes());
    return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

export default function CalendarShell() {
    const [items, setItems] = useState<CalendarEvent[]>([]);
    const [loading, setLoading] = useState(true);

    const calRef = useRef<FullCalendarType | null>(null);

    // modal state
    const [open, setOpen] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const [form, setForm] = useState({
        title: "",
        startAt: "",
        endAt: "",
        location: "",
        type: "event" as EventType,
        notes: "",
    });

    async function load() {
        setLoading(true);
        const res = await fetch("/api/events", { cache: "no-store" });
        const data = await res.json();
        setItems(data.items || []);
        setLoading(false);
    }

    useEffect(() => {
        let mounted = true;

        (async () => {
            setLoading(true);
            const res = await fetch("/api/events", { cache: "no-store" });
            const data = await res.json();

            if (mounted) {
                setItems(data.items || []);
                setLoading(false);
            }
        })();

        return () => {
            mounted = false;
        };
    }, []);


    const fcEvents: UiEvent[] = useMemo(() => {
        return items.map((e) => ({
            id: e.id,
            title: e.title,
            start: e.startAt,
            end: e.endAt || undefined,
            extendedProps: {
                location: e.location,
                type: e.type,
                notes: e.notes,
            },
        }));
    }, [items]);

    function openCreateWithDate(date: Date) {
        setSelectedId(null);
        setForm((prev) => ({
            ...prev,
            title: "",
            startAt: toLocalDateTimeInputValue(date),
            endAt: "",
            location: "",
            type: "event",
            notes: "",
        }));
        setOpen(true);
    }

    function openViewEvent(id: string) {
        const ev = items.find((x) => x.id === id);
        if (!ev) return;

        setSelectedId(id);
        setForm({
            title: ev.title || "",
            startAt: ev.startAt ? toLocalDateTimeInputValue(new Date(ev.startAt)) : "",
            endAt: ev.endAt ? toLocalDateTimeInputValue(new Date(ev.endAt)) : "",
            location: ev.location || "",
            type: (ev.type || "event") as EventType,
            notes: ev.notes || "",
        });
        setOpen(true);
    }

    async function onDateClick(arg: DateClickArg) {
        // FullCalendar month grid -> dateStr biasanya yyyy-mm-dd (tanpa jam)
        const date = new Date(arg.date);
        // default jam 19:00 biar enak untuk event malam (opsional)
        date.setHours(19, 0, 0, 0);
        openCreateWithDate(date);
    }

    function onEventClick(arg: EventClickArg) {
        openViewEvent(arg.event.id);
    }

    async function onSubmit() {
        // Basic validation
        if (!form.title.trim()) return alert("Judul wajib diisi");
        if (!form.startAt) return alert("Tanggal & jam mulai wajib diisi");

        const payload = {
            title: form.title.trim(),
            startAt: new Date(form.startAt).toISOString(),
            endAt: form.endAt ? new Date(form.endAt).toISOString() : null,
            location: form.location.trim(),
            type: form.type,
            notes: form.notes.trim(),
        };

        if (selectedId) return;

        const res = await fetch("/api/events", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        if (!res.ok) {
            alert("Gagal simpan event");
            return;
        }

        setOpen(false);
        await load();
    }

    async function onUpdate() {
        if (!selectedId) return;

        if (!form.title.trim()) return alert("Judul wajib diisi");
        if (!form.startAt) return alert("Tanggal & jam mulai wajib diisi");

        const payload = {
            title: form.title.trim(),
            startAt: new Date(form.startAt).toISOString(),
            endAt: form.endAt ? new Date(form.endAt).toISOString() : null,
            location: form.location.trim(),
            type: form.type,
            notes: form.notes.trim(),
        };

        const res = await fetch(`/api/events/${selectedId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            alert(data?.message || "Gagal update event");
            return;
        }

        setOpen(false);
        await load();
    }

    async function onEventChange(arg: any) {
        const id = arg.event.id;
        const start = arg.event.start;
        const end = arg.event.end;

        if (!id || !start) return;

        const payload = {
            startAt: start.toISOString(),
            endAt: end ? end.toISOString() : null,
        };

        const res = await fetch(`/api/events/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            alert(data?.message || "Gagal update tanggal event, mengembalikan posisi.");
            arg.revert();
            return;
        }

        await load();
    }

    async function onSelect(arg: any) {
    // arg.start, arg.end adalah Date
    setSelectedId(null);
    setForm((prev) => ({
        ...prev,
        title: "",
        startAt: toLocalDateTimeInputValue(arg.start),
        endAt: toLocalDateTimeInputValue(arg.end),
        location: "",
        type: "event",
        notes: "",
    }));
    setOpen(true);
}

    async function onDelete() {
        if (!selectedId) return;

        const ok = confirm("Yakin mau hapus event ini?");
        if (!ok) return;

        const res = await fetch(`/api/events/${selectedId}`, {
            method: "DELETE",
        });

        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            alert(data?.message || "Gagal hapus event");
            return;
        }

        setOpen(false);
        setSelectedId(null);
        await load();
    }

    const currentEvent = selectedId ? items.find((x) => x.id === selectedId) : null;

    return (
        <div className="rounded-2xl border bg-gray-700 shadow-sm">
            <div className="flex items-center justify-between p-4 border-b">
                <div className="text-sm text-white">
                    {loading ? "Memuat..." : `${items.length} event`}
                </div>

                <h1 className="text-2xl font-semibold">Memoire Calendar</h1>

                <input
                    type="month"
                    onChange={(e) => {
                        const v = e.target.value; // "1999-07"
                        if (!v) return;
                        calRef.current?.getApi().gotoDate(v + "-01");
                    }}
                />

                <button
                    className="rounded-xl bg-black text-white px-4 py-2 text-sm"
                    onClick={() => openCreateWithDate(new Date())}
                >
                    + Tambah
                </button>
            </div>

            <div className="p-3 md:p-4">
                <FullCalendar ref={calRef}
                    plugins={[dayGridPlugin, interactionPlugin]}
                    initialView="dayGridMonth"
                    height="auto"
                    headerToolbar={{
                        left: "prev,next today",
                        center: "title",
                        right: "dayGridMonth",
                    }}
                    dayMaxEvents={true}
                    dateClick={onDateClick}
                    eventClick={onEventClick}
                    events={fcEvents}
                    // eventTimeFormat={{
                    //     hour: "2-digit",
                    //     minute: "2-digit",
                    //     meridiem: false,
                    // }}
                    // displayEventTime={false}
                    editable={true}
                    eventStartEditable={true}
                    eventDurationEditable={true}
                    eventChange={onEventChange}
                    selectable={true}
                    selectMirror={true}
                    select={onSelect}
                />
            </div>

            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-gray-500 shadow-lg">
                        <div className="flex items-center justify-between p-4 border-b">
                            <div>
                                <h2 className="text-lg font-semibold">
                                    {selectedId ? "Detail Event" : "Tambah Event"}
                                </h2>
                                {selectedId && (
                                    <p className="text-xs text-neutral-600">ID: {selectedId}</p>
                                )}
                            </div>
                            <button
                                className="rounded-xl border px-3 py-1.5 text-sm"
                                onClick={() => setOpen(false)}
                            >
                                Tutup
                            </button>
                        </div>

                        <div className="p-4 space-y-3">
                            <div>
                                <label className="text-sm font-medium">Judul</label>
                                <input
                                    className="mt-1 w-full rounded-xl border p-3"
                                    value={form.title}
                                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                                    placeholder="Contoh: Ngedate di Fort Rotterdam"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label className="text-sm font-medium">Mulai</label>
                                    <input
                                        className="mt-1 w-full rounded-xl border p-3"
                                        type="datetime-local"
                                        value={form.startAt}
                                        onChange={(e) => setForm({ ...form, startAt: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="text-sm font-medium">Selesai (opsional)</label>
                                    <input
                                        className="mt-1 w-full rounded-xl border p-3"
                                        type="datetime-local"
                                        value={form.endAt}
                                        onChange={(e) => setForm({ ...form, endAt: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label className="text-sm font-medium">Kategori</label>
                                    <select
                                        className="mt-1 w-full rounded-xl border p-3"
                                        value={form.type}
                                        onChange={(e) => setForm({ ...form, type: e.target.value as EventType })}
                                    >
                                        <option value="event">Acara</option>
                                        <option value="birthday">Ulang Tahun</option>
                                        <option value="anniv">Anniversary</option>
                                        <option value="date">Date</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-sm font-medium">Lokasi</label>
                                    <input
                                        className="mt-1 w-full rounded-xl border p-3"
                                        value={form.location}
                                        onChange={(e) => setForm({ ...form, location: e.target.value })}
                                        placeholder="Alamat / nama tempat"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-sm font-medium">Catatan</label>
                                <textarea
                                    className="mt-1 w-full rounded-xl border p-3 min-h-22.5"
                                    value={form.notes}
                                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                                    placeholder="Contoh: jam 7 ketemu, bawa hadiah kecil, dsb."
                                />
                            </div>

                            {selectedId && currentEvent && (
                                <div className="flex gap-2">
                                    <a
                                        className="rounded-xl border px-4 py-2 text-sm"
                                        href={`/api/events/${selectedId}/ics`}
                                    >
                                        Add to iPhone Calendar (.ics)
                                    </a>
                                    {currentEvent.location && (
                                        <a
                                            className="rounded-xl border px-4 py-2 text-sm"
                                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                                currentEvent.location
                                            )}`}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            Buka Maps
                                        </a>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="flex items-center justify-between gap-2 p-4 border-t">
                            {selectedId ? (
                                <>
                                    <button
                                        className="rounded-xl border px-4 py-2 text-sm"
                                        onClick={onDelete}
                                    >
                                        Hapus
                                    </button>

                                    <div className="flex items-center gap-2">
                                        <button
                                            className="rounded-xl border px-4 py-2 text-sm"
                                            onClick={() => setOpen(false)}
                                        >
                                            Batal
                                        </button>
                                        <button
                                            className="rounded-xl bg-black text-white px-4 py-2 text-sm"
                                            onClick={onUpdate}
                                        >
                                            Update
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <div className="flex w-full justify-end gap-2">
                                    <button
                                        className="rounded-xl border px-4 py-2 text-sm"
                                        onClick={() => setOpen(false)}
                                    >
                                        Batal
                                    </button>
                                    <button
                                        className="rounded-xl bg-black text-white px-4 py-2 text-sm"
                                        onClick={onSubmit}
                                    >
                                        Simpan
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}