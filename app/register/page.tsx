"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiPost } from "@/lib/api-client";
import { Button, Field, Input, Select } from "@/components/ui/primitives";
import { LogoMark } from "@/components/icons";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"customer" | "shopper">("customer");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const user = await apiPost<{ role: string }>("/api/auth/register", { name: name.trim(), email: email.trim().toLowerCase(), password, role });
      router.push(user.role === "shopper" ? "/shopper" : "/");
      router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Registration failed"); }
    finally { setBusy(false); }
  }
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-[var(--radius-lg)] border border-border-subtle bg-white p-7 shadow-sm">
        <div className="flex items-center gap-2"><LogoMark size={36} /><h1 className="text-2xl font-bold">Create your Cartly account</h1></div>
        <p className="mt-1 text-sm text-text-secondary">Shop grocery, pharmacy and pet stores near you.</p>
        <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
          <Field label="Full name" htmlFor="reg-name"><Input id="reg-name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Email" htmlFor="reg-email"><Input id="reg-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Password" htmlFor="reg-password" hint="At least 8 characters with a letter and a number."><Input id="reg-password" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          <Field label="Account type" htmlFor="reg-role"><Select id="reg-role" value={role} onChange={(e) => setRole(e.target.value as "customer" | "shopper")}><option value="customer">Customer</option><option value="shopper">Shopper (simulated)</option></Select></Field>
          {error ? <p role="alert" className="rounded-[var(--radius-md)] bg-red-50 px-3 py-2 text-sm text-danger">{error}</p> : null}
          <Button type="submit" size="lg" loading={busy} className="w-full">Create account</Button>
        </form>
        <p className="mt-4 text-center text-sm text-text-secondary">Already have an account? <Link href="/login" className="font-semibold text-accent hover:underline">Log in</Link></p>
      </div>
    </div>
  );
}
