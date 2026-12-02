"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "./AuthProvider";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { user, isLoading, login, register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && user) router.replace("/");
  }, [isLoading, user, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setIsSubmitting(true);
    try {
      if (mode === "register") await register({ name, email, password });
      else await login({ email, password });
      router.replace("/");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to authenticate");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading || user) return null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
      <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
        <Link href="/" className="text-sm text-cyan-400 hover:text-cyan-300">← Back to URL Shortener</Link>
        <h1 className="mt-6 text-3xl font-bold">{mode === "register" ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-2 text-slate-400">{mode === "register" ? "Save and manage your links securely." : "Log in to continue to your account."}</p>
        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {mode === "register" && <div><label htmlFor="name" className="mb-1 block text-sm text-slate-300">Name</label><input id="name" required minLength={2} value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-cyan-400" /></div>}
          <div><label htmlFor="email" className="mb-1 block text-sm text-slate-300">Email</label><input id="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-cyan-400" /></div>
          <div><label htmlFor="password" className="mb-1 block text-sm text-slate-300">Password</label><input id="password" type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-cyan-400" /></div>
          {error && <p className="text-sm text-rose-300" role="alert">{error}</p>}
          <button type="submit" disabled={isSubmitting} className="w-full rounded-lg bg-cyan-400 px-5 py-3 font-semibold text-slate-950 hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? "Please wait..." : mode === "register" ? "Create account" : "Log in"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-400">{mode === "register" ? "Already have an account? " : "Need an account? "}<Link href={mode === "register" ? "/login" : "/register"} className="text-cyan-400 hover:underline">{mode === "register" ? "Log in" : "Register"}</Link></p>
      </section>
    </main>
  );
}
