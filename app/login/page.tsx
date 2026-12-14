"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiPost } from "@/lib/api-client";
import { Button, Field, Input } from "@/components/ui/primitives";
import { LogoMark } from "@/components/icons";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("demo@cartly.test");
  const [password, setPassword] = useState("Demo1234!");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const user = await apiPost<{ role: string }>("/api/auth/login", { email: email.trim().toLowerCase(), password });
      router.push(user.role === "shopper" ? "/shopper" : "/");
      router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Login failed"); }
    finally { setBusy(false); }
  }
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-[var(--radius-lg)] border border-border-subtle bg-white p-7 shadow-sm">
        <div className="flex items-center gap-2"><LogoMark size={36} /><h1 className="text-2xl font-bold">Welcome to Cartly</h1></div>
        <p className="mt-1 text-sm text-text-secondary">Log in to shop stores near you. Demo account is pre-filled — just press Log in.</p>
        <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
          <Field label="Email" htmlFor="login-email"><Input id="login-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Password" htmlFor="login-password"><Input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          {error ? <p role="alert" className="rounded-[var(--radius-md)] bg-red-50 px-3 py-2 text-sm text-danger">{error}</p> : null}
          <Button type="submit" size="lg" loading={busy} className="w-full">Log in</Button>
        </form>
        <p className="mt-4 text-center text-sm text-text-secondary">New to Cartly? <Link href="/register" className="font-semibold text-accent hover:underline">Create an account</Link></p>
        <p className="mt-2 text-center text-xs text-text-muted">Shopper demo: shopper@cartly.test / Demo1234!</p>
      </div>
    </div>
  );
}
