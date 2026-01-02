"use client";
import { useState } from "react";

export default function LoginPage() {
    const [password, setPassword] = useState("");
    const [err, setErr] = useState<string | null>(null);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setErr(null);

        const res = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password }),
        });

        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            setErr(data?.message || "Login gagal");
            return;
        }

        window.location.href = "/";
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-6">
            <form onSubmit={onSubmit} className="w-full max-w-sm rounded-2xl border p-6 shadow">
                <h1 className="text-xl font-semibold">Masuk</h1>
                <p className="text-sm text-neutral-600 mt-1">Masukkan password untuk membuka kalender.</p>

                <input
                    className="mt-4 w-full rounded-xl border p-3"
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />

                {err && <p className="mt-3 text-sm text-red-600">{err}</p>}

                <button className="mt-4 w-full rounded-xl bg-black text-white py-3">
                    Masuk
                </button>
            </form>
        </div>
    );
}