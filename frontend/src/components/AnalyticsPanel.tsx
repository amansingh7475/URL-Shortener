"use client";

import { useEffect, useState } from "react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";
type Period = 7 | 30 | 90;
type DailyItem = { date: string; clicks: number };
type BreakdownItem = { name: string; count: number };
type AnalyticsData = { days: Period; totalClicks: number; dailyClicks: DailyItem[]; devices: BreakdownItem[]; browsers: BreakdownItem[]; referrers: BreakdownItem[]; countries: BreakdownItem[] };
type OverviewData = AnalyticsData & { totalUrls: number; topUrls: Array<{ urlId: string; clicks: number; originalUrl: string; shortCode: string; shortUrl: string }> };

function BarList({ title, items }: { title: string; items: BreakdownItem[] }) {
  const max = Math.max(...items.map((item) => item.count), 1);
  return <div><h3 className="text-sm font-semibold text-slate-200">{title}</h3>{items.length === 0 ? <p className="mt-3 text-sm text-slate-500">No data available</p> : <div className="mt-3 space-y-3">{items.map((item) => <div key={item.name}><div className="flex justify-between gap-3 text-xs text-slate-400"><span className="truncate" title={item.name}>{item.name}</span><span>{item.count}</span></div><div className="mt-1 h-1.5 rounded-full bg-slate-800"><div className="h-1.5 rounded-full bg-cyan-400" style={{ width: `${(item.count / max) * 100}%` }} /></div></div>)}</div>}</div>;
}

function DailyChart({ items }: { items: DailyItem[] }) {
  const max = Math.max(...items.map((item) => item.clicks), 1);
  return <div><h3 className="text-sm font-semibold text-slate-200">Daily clicks</h3>{items.length === 0 ? <p className="mt-3 text-sm text-slate-500">No clicks in this period</p> : <div className="mt-4 flex h-32 items-end gap-1 overflow-x-auto pb-5">{items.map((item) => <div key={item.date} className="group relative flex h-full min-w-[10px] flex-1 items-end" title={`${item.date}: ${item.clicks}`}><div className="w-full rounded-t bg-cyan-400 transition group-hover:bg-cyan-300" style={{ height: `${Math.max((item.clicks / max) * 100, 4)}%` }} /></div>)}</div>}</div>;
}

function PeriodSelect({ value, onChange }: { value: Period; onChange: (value: Period) => void }) {
  return <select value={value} onChange={(event) => onChange(Number(event.target.value) as Period)} className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-cyan-400"><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></select>;
}

export function AnalyticsOverview() {
  const [period, setPeriod] = useState<Period>(7);
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    fetch(`${apiUrl}/analytics/overview?days=${period}`, { credentials: "include" })
      .then(async (response) => { const result = (await response.json().catch(() => ({}))) as { data?: OverviewData; message?: string }; if (!response.ok || !result.data) throw new Error(result.message ?? "Unable to load analytics"); return result.data; })
      .then(setData)
      .catch((requestError) => setError(requestError instanceof Error ? requestError.message : "Unable to load analytics"))
      .finally(() => setIsLoading(false));
  }, [period]);

  return <section className="mt-10"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">Insights</p><h2 className="mt-1 text-2xl font-bold">Analytics overview</h2></div><PeriodSelect value={period} onChange={setPeriod} /></div>{error ? <p className="mt-5 text-sm text-rose-300" role="alert">{error}</p> : isLoading ? <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-400">Loading analytics...</div> : data ? <><div className="mt-5 grid gap-4 sm:grid-cols-2"><div className="rounded-xl border border-slate-800 bg-slate-900 p-5"><p className="text-sm text-slate-400">Total clicks</p><p className="mt-2 text-3xl font-bold">{data.totalClicks}</p></div><div className="rounded-xl border border-slate-800 bg-slate-900 p-5"><p className="text-sm text-slate-400">Total shortened URLs</p><p className="mt-2 text-3xl font-bold">{data.totalUrls}</p></div></div><div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]"><div className="rounded-xl border border-slate-800 bg-slate-900 p-5"><DailyChart items={data.dailyClicks} /></div><div className="rounded-xl border border-slate-800 bg-slate-900 p-5"><h3 className="text-sm font-semibold text-slate-200">Top performing URLs</h3>{data.topUrls.length === 0 ? <p className="mt-3 text-sm text-slate-500">No clicks in this period</p> : <div className="mt-3 space-y-3">{data.topUrls.map((url) => <div key={url.urlId} className="flex items-center justify-between gap-3 text-sm"><span className="truncate text-slate-300" title={url.originalUrl}>{url.shortCode}</span><span className="shrink-0 text-cyan-400">{url.clicks} clicks</span></div>)}</div>}</div></div></> : null}</section>;
}

export function UrlAnalytics({ urlId, onClose }: { urlId: string; onClose: () => void }) {
  const [period, setPeriod] = useState<Period>(7);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    fetch(`${apiUrl}/analytics/urls/${urlId}?days=${period}`, { credentials: "include" })
      .then(async (response) => { const result = (await response.json().catch(() => ({}))) as { data?: AnalyticsData; message?: string }; if (!response.ok || !result.data) throw new Error(result.message ?? "Unable to load URL analytics"); return result.data; })
      .then(setData)
      .catch((requestError) => setError(requestError instanceof Error ? requestError.message : "Unable to load URL analytics"))
      .finally(() => setIsLoading(false));
  }, [period, urlId]);

  return <section className="mt-8 rounded-xl border border-cyan-900/60 bg-slate-900 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">URL analytics</p><h2 className="mt-1 text-xl font-bold">Click details</h2></div><div className="flex gap-2"><PeriodSelect value={period} onChange={setPeriod} /><button type="button" onClick={onClose} className="rounded-md border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:text-white">Close</button></div></div>{error ? <p className="mt-5 text-sm text-rose-300" role="alert">{error}</p> : isLoading ? <p className="mt-5 text-sm text-slate-400">Loading URL analytics...</p> : data ? <><p className="mt-5 text-3xl font-bold">{data.totalClicks}<span className="ml-2 text-sm font-normal text-slate-400">clicks</span></p><div className="mt-5 rounded-lg border border-slate-800 p-4"><DailyChart items={data.dailyClicks} /></div><div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4"><BarList title="Devices" items={data.devices} /><BarList title="Browsers" items={data.browsers} /><BarList title="Referrers" items={data.referrers} /><div><BarList title="Countries" items={data.countries} />{data.countries.length === 0 && <p className="mt-2 text-xs text-slate-500">No reliable country data available.</p>}</div></div></> : null}</section>;
}
