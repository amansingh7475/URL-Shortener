"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";

export function AuthNav() {
  const { user, isLoading, logout } = useAuth();

  return (
    <nav className="absolute left-0 right-0 top-0 mx-auto flex max-w-6xl items-center justify-end gap-4 px-6 py-5 text-sm">
      {!isLoading && user ? (
        <>
          <Link href="/dashboard" className="text-slate-300 hover:text-cyan-300">Dashboard</Link>
          <span className="text-slate-300">Hi, {user.name}</span>
          <button type="button" onClick={logout} className="rounded-md border border-slate-700 px-3 py-2 text-slate-200 hover:border-cyan-400 hover:text-cyan-300">Log out</button>
        </>
      ) : !isLoading ? (
        <>
          <Link href="/login" className="text-slate-300 hover:text-cyan-300">Log in</Link>
          <Link href="/register" className="rounded-md bg-cyan-400 px-3 py-2 font-semibold text-slate-950 hover:bg-cyan-300">Create account</Link>
        </>
      ) : null}
    </nav>
  );
}
