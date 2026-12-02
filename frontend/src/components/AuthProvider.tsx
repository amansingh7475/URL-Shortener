"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

export type AuthUser = { id: string; name: string; email: string; createdAt?: string; updatedAt?: string };
type Credentials = { email: string; password: string };
type RegisterCredentials = Credentials & { name: string };
type AuthContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  login: (credentials: Credentials) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function getError(response: Response): Promise<Error> {
  const result = (await response.json().catch(() => ({}))) as { message?: string };
  return new Error(result.message ?? "Authentication request failed");
}

export function AuthProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch(`${apiUrl}/auth/me`, { credentials: "include" })
      .then(async (response) => (response.ok ? response.json() : null))
      .then((result: { data?: { user: AuthUser } } | null) => setUser(result?.data?.user ?? null))
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false));
  }, []);

  async function authenticate(path: string, credentials: Credentials | RegisterCredentials) {
    const response = await fetch(`${apiUrl}/auth/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(credentials),
    });
    if (!response.ok) throw await getError(response);
    const result = (await response.json()) as { data: { user: AuthUser } };
    setUser(result.data.user);
  }

  async function logout() {
    await fetch(`${apiUrl}/auth/logout`, { method: "POST", credentials: "include" });
    setUser(null);
  }

  const value = useMemo(() => ({ user, isLoading, login: (credentials: Credentials) => authenticate("login", credentials), register: (credentials: RegisterCredentials) => authenticate("register", credentials), logout }), [user, isLoading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
