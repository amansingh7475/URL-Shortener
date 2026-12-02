import type { Metadata } from "next";
import { AuthNav } from "../components/AuthNav";
import { AuthProvider } from "../components/AuthProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "URL Shortener",
  description: "A professional URL shortener foundation",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><AuthProvider><AuthNav />{children}</AuthProvider></body>
    </html>
  );
}
