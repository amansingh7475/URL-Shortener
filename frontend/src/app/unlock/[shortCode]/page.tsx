"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

export default function UnlockPage() {
  const params = useParams<{ shortCode: string }>();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const response = await fetch(`${apiUrl}/urls/${encodeURIComponent(params.shortCode)}/unlock`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      const result = (await response.json().catch(() => ({}))) as { data?: { redirectUrl: string }; message?: string };
      if (!response.ok || !result.data?.redirectUrl) throw new Error(result.message ?? "Unable to unlock this URL");
      window.location.assign(result.data.redirectUrl);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to unlock this URL");
    } finally {
      setIsSubmitting(false);
    }
  }

  return <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white"><section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl"><Link href="/" className="text-sm text-cyan-400 hover:text-cyan-300">← URL Shortener</Link><h1 className="mt-6 text-3xl font-bold">Protected link</h1><p className="mt-2 text-slate-400">Enter the password to continue to this destination.</p><form onSubmit={submit} className="mt-7 space-y-4"><label htmlFor="unlock-password" className="block text-sm text-slate-300">Password<input id="unlock-password" type="password" required autoFocus value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-cyan-400" /></label>{error && <p className="text-sm text-rose-300" role="alert">{error}</p>}<button type="submit" disabled={isSubmitting} className="w-full rounded-lg bg-cyan-400 px-5 py-3 font-semibold text-slate-950 hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? "Checking..." : "Continue"}</button></form></section></main>;
}
