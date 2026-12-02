import type { Request } from "express";

type ClickMetadata = { deviceType: string; browser: string; operatingSystem: string; referrer: string };

export function getClickMetadata(request: Request): ClickMetadata {
  const userAgent = request.get("user-agent") ?? "";
  const browser = /Edg\//i.test(userAgent) ? "Edge" : /Chrome\//i.test(userAgent) ? "Chrome" : /Firefox\//i.test(userAgent) ? "Firefox" : /Safari\//i.test(userAgent) ? "Safari" : /MSIE|Trident/i.test(userAgent) ? "Internet Explorer" : "Other";
  const operatingSystem = /Windows/i.test(userAgent) ? "Windows" : /Android/i.test(userAgent) ? "Android" : /iPhone|iPad|iPod/i.test(userAgent) ? "iOS" : /Mac OS X/i.test(userAgent) ? "macOS" : /Linux/i.test(userAgent) ? "Linux" : "Other";
  const deviceType = /iPad|Tablet|Android(?!.*Mobile)/i.test(userAgent) ? "Tablet" : /Mobile|Android|iPhone|iPod/i.test(userAgent) ? "Mobile" : "Desktop";
  return { deviceType, browser, operatingSystem, referrer: request.get("referer") ?? "Direct" };
}
