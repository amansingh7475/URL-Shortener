"use client";

import { useState } from "react";
import { QrCodePreview } from "../components/QrCodePreview";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

export default function Home() {
  const [longUrl, setLongUrl] = useState("");
  const [shortUrl, setShortUrl] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    setMessage("");
    setShortUrl("");

    try {
      const response = await fetch(`${apiUrl}/urls/shorten`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ originalUrl: longUrl, customCode: customCode.trim() || undefined, expiresAt: expiresAt || undefined, password: password || undefined }),
      });
      const result = (await response.json()) as { data?: { shortUrl: string; expiresAt?: string; isPasswordProtected?: boolean }; message?: string };

      if (!response.ok || !result.data?.shortUrl) {
        throw new Error(result.message ?? "Unable to shorten this URL");
      }

      setShortUrl(result.data.shortUrl);
      setCustomCode("");
      setExpiresAt("");
      setPassword("");
      setMessage("Your short URL is ready");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function copyShortUrl() {
    await navigator.clipboard.writeText(shortUrl);
    setMessage("Short URL copied to clipboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 pt-16 text-white">
      <section className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-10 shadow-2xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-cyan-400">Part 1 · Foundation</p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">URL Shortener</h1>
        <p className="mt-5 max-w-xl text-lg leading-8 text-slate-300">Turn long links into simple, shareable URLs in seconds.</p>
        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <label htmlFor="long-url" className="sr-only">Long URL</label>
          <input id="long-url" type="url" required value={longUrl} onChange={(event) => setLongUrl(event.target.value)} placeholder="https://example.com/your-long-url" className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400" />
          <button type="submit" disabled={isSubmitting} className="rounded-lg bg-cyan-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60">
            {isSubmitting ? "Shortening..." : "Shorten URL"}
          </button>
        </form>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm text-slate-300">Custom code <span className="text-slate-500">(optional)</span><input value={customCode} onChange={(event) => setCustomCode(event.target.value)} pattern="[A-Za-z0-9_-]{3,32}" placeholder="my-link" className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-cyan-400" /></label>
          <label className="text-sm text-slate-300">Expires at <span className="text-slate-500">(optional)</span><input type="datetime-local" min={new Date(Date.now() + 60000).toISOString().slice(0, 16)} value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-cyan-400" /></label>
        </div>
        <label className="mt-3 block text-sm text-slate-300">Password protect <span className="text-slate-500">(optional, minimum 8 characters)</span><input type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Leave blank for an open link" className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-cyan-400" /></label>
        {shortUrl && (
          <div className="mt-5 flex flex-col gap-3 rounded-lg border border-emerald-900 bg-emerald-950/40 p-4 sm:flex-row sm:items-center">
            <a href={shortUrl} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-emerald-300 hover:underline">{shortUrl}</a>
            <button type="button" onClick={copyShortUrl} className="rounded-md border border-emerald-700 px-4 py-2 text-sm font-medium text-emerald-200 hover:bg-emerald-900">Copy</button>
          </div>
        )}
        {shortUrl && <div className="mt-5 rounded-lg border border-slate-800 bg-slate-950/50 p-4"><p className="mb-3 text-sm font-medium text-slate-200">QR code</p><QrCodePreview shortUrl={shortUrl} /></div>}
        {message && <p className="mt-3 text-sm text-emerald-300" role="status">{message}</p>}
        {error && <p className="mt-3 text-sm text-rose-300" role="alert">{error}</p>}
      </section>
    </main>
  );
}
