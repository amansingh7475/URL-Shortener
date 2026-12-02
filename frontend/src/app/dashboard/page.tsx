"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../components/AuthProvider";
import { AnalyticsOverview, UrlAnalytics } from "../../components/AnalyticsPanel";
import { QrCodePreview } from "../../components/QrCodePreview";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";
type DashboardUrl = { _id: string; originalUrl: string; shortCode: string; shortUrl: string; createdAt: string; isActive: boolean; expiresAt?: string; isPasswordProtected?: boolean };
type Pagination = { page: number; limit: number; total: number; totalPages: number };

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [urls, setUrls] = useState<DashboardUrl[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 8, total: 0, totalPages: 0 });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedAnalyticsId, setSelectedAnalyticsId] = useState<string | null>(null);
  const [selectedQrId, setSelectedQrId] = useState<string | null>(null);

  const loadUrls = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ page: String(pagination.page), limit: String(pagination.limit) });
      if (search) query.set("search", search);
      const response = await fetch(`${apiUrl}/urls?${query.toString()}`, { credentials: "include" });
      const result = (await response.json().catch(() => ({}))) as { data?: { urls: DashboardUrl[]; pagination: Pagination }; message?: string };
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      if (!response.ok || !result.data) throw new Error(result.message ?? "Unable to load your URLs");
      setUrls(result.data.urls);
      setPagination(result.data.pagination);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to load your URLs");
    } finally {
      setIsLoading(false);
    }
  }, [pagination.limit, pagination.page, router, search, user]);

  useEffect(() => {
    if (!isAuthLoading && !user) router.replace("/login");
  }, [isAuthLoading, router, user]);

  useEffect(() => {
    void loadUrls();
  }, [loadUrls]);

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPagination((current) => ({ ...current, page: 1 }));
    setSearch(searchInput.trim());
  }

  async function copyUrl(shortUrl: string) {
    await navigator.clipboard.writeText(shortUrl);
    setNotice("Short URL copied to clipboard");
    window.setTimeout(() => setNotice(""), 2500);
  }

  async function deleteUrl(id: string) {
    if (!window.confirm("Delete this shortened URL? This cannot be undone.")) return;
    setError("");
    try {
      const response = await fetch(`${apiUrl}/urls/${id}`, { method: "DELETE", credentials: "include" });
      const result = (await response.json().catch(() => ({}))) as { message?: string };
      if (!response.ok) throw new Error(result.message ?? "Unable to delete URL");
      setNotice("URL deleted");
      if (urls.length === 1 && pagination.page > 1) setPagination((current) => ({ ...current, page: current.page - 1 }));
      else void loadUrls();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to delete URL");
    }
  }

  if (isAuthLoading || !user) return <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">Checking your session...</main>;

  return (
    <main className="min-h-screen bg-slate-950 px-6 pb-12 pt-28 text-white">
      <section className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><p className="text-sm font-semibold uppercase tracking-[0.25em] text-cyan-400">Your workspace</p><h1 className="mt-2 text-4xl font-bold tracking-tight">Dashboard</h1><p className="mt-2 text-slate-400">Manage the links you have created.</p></div>
          <Link href="/" className="w-fit rounded-lg bg-cyan-400 px-4 py-3 font-semibold text-slate-950 hover:bg-cyan-300">Shorten a URL</Link>
        </div>
        <form onSubmit={submitSearch} className="mt-8 flex max-w-2xl gap-3">
          <label htmlFor="dashboard-search" className="sr-only">Search URLs</label>
          <input id="dashboard-search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search by original URL or short code" className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 outline-none placeholder:text-slate-500 focus:border-cyan-400" />
          <button type="submit" className="rounded-lg border border-slate-700 px-5 py-3 font-medium text-slate-200 hover:border-cyan-400 hover:text-cyan-300">Search</button>
        </form>
        {urls.length > 0 && <label className="mt-4 block max-w-2xl text-sm text-slate-400">View URL analytics<select value={selectedAnalyticsId ?? ""} onChange={(event) => setSelectedAnalyticsId(event.target.value || null)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-slate-200 outline-none focus:border-cyan-400"><option value="">Select a URL</option>{urls.map((url) => <option key={url._id} value={url._id}>{url.shortCode} · {url.originalUrl}</option>)}</select></label>}
        {urls.length > 0 && <label className="mt-4 block max-w-2xl text-sm text-slate-400">Generate a QR code<select value={selectedQrId ?? ""} onChange={(event) => setSelectedQrId(event.target.value || null)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-slate-200 outline-none focus:border-cyan-400"><option value="">Select a URL</option>{urls.map((url) => <option key={url._id} value={url._id}>{url.shortCode}</option>)}</select></label>}
        {selectedQrId && <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900 p-5"><QrCodePreview shortUrl={urls.find((url) => url._id === selectedQrId)?.shortUrl ?? ""} /></div>}
        {notice && <p className="mt-4 text-sm text-emerald-300" role="status">{notice}</p>}
        {error && <p className="mt-4 text-sm text-rose-300" role="alert">{error}</p>}
        <AnalyticsOverview />
        {urls.length > 0 && <div className="mt-5 flex flex-wrap gap-2 text-xs">{urls.map((url) => { const expired = Boolean(url.expiresAt && new Date(url.expiresAt).getTime() <= Date.now()); return <span key={url._id} className={`rounded-full border px-3 py-1 ${expired ? "border-rose-900 text-rose-300" : "border-slate-700 text-slate-400"}`}>{url.shortCode}: {expired ? "Expired" : url.expiresAt ? `Expires ${new Date(url.expiresAt).toLocaleString()}` : "No expiry"}{url.isPasswordProtected ? " · Protected" : ""}</span>; })}</div>}
        <div className="mt-6 overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
          {isLoading ? <div className="p-8 text-center text-slate-400">Loading your URLs...</div> : urls.length === 0 ? <div className="p-12 text-center"><p className="text-lg font-medium">{search ? "No URLs match your search" : "No shortened URLs yet"}</p><p className="mt-2 text-slate-400">{search ? "Try a different search term." : "Create your first short link from the home page."}</p></div> : <div className="divide-y divide-slate-800">{urls.map((url) => <article key={url._id} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between"><div className="min-w-0"><p className="truncate text-slate-300" title={url.originalUrl}>{url.originalUrl}</p><div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"><a href={url.shortUrl} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline">{url.shortUrl}</a><span className="text-slate-500">Code: {url.shortCode}</span><span className="text-slate-500">{new Date(url.createdAt).toLocaleDateString()}</span></div></div><div className="flex shrink-0 gap-2"><button type="button" onClick={() => copyUrl(url.shortUrl)} className="rounded-md border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:border-cyan-400 hover:text-cyan-300">Copy</button><button type="button" onClick={() => deleteUrl(url._id)} className="rounded-md border border-rose-900 px-3 py-2 text-sm text-rose-300 hover:bg-rose-950">Delete</button></div></article>)}</div>}
        </div>
        {selectedAnalyticsId && <UrlAnalytics urlId={selectedAnalyticsId} onClose={() => setSelectedAnalyticsId(null)} />}
        {pagination.totalPages > 1 && <div className="mt-5 flex items-center justify-between text-sm text-slate-400"><button type="button" disabled={pagination.page <= 1} onClick={() => setPagination((current) => ({ ...current, page: current.page - 1 }))} className="rounded-md border border-slate-700 px-4 py-2 text-slate-200 disabled:cursor-not-allowed disabled:opacity-40">Previous</button><span>Page {pagination.page} of {pagination.totalPages}</span><button type="button" disabled={pagination.page >= pagination.totalPages} onClick={() => setPagination((current) => ({ ...current, page: current.page + 1 }))} className="rounded-md border border-slate-700 px-4 py-2 text-slate-200 disabled:cursor-not-allowed disabled:opacity-40">Next</button></div>}
      </section>
    </main>
  );
}
