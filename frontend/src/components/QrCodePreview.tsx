"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

export function QrCodePreview({ shortUrl }: { shortUrl: string }) {
  const [dataUrl, setDataUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(shortUrl, { width: 220, margin: 2, errorCorrectionLevel: "M" })
      .then((value) => { if (active) setDataUrl(value); })
      .catch(() => { if (active) setError("Unable to generate QR code"); });
    return () => { active = false; };
  }, [shortUrl]);

  if (error) return <p className="text-sm text-rose-300">{error}</p>;
  if (!dataUrl) return <p className="text-sm text-slate-400">Generating QR code...</p>;
  return <div className="flex flex-wrap items-center gap-4"><img src={dataUrl} alt={`QR code for ${shortUrl}`} className="h-40 w-40 rounded-lg bg-white p-2" /><a href={dataUrl} download="url-shortener-qr.png" className="rounded-md border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:border-cyan-400 hover:text-cyan-300">Download QR</a></div>;
}
