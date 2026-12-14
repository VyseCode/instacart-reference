"use client";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { StarIcon } from "@/components/icons";

type BtnVariant = "primary" | "secondary" | "ghost" | "danger";
type BtnSize = "sm" | "md" | "lg";
const btnBase = "inline-flex items-center justify-center gap-2 font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none";

export function Button({ variant = "primary", size = "md", loading, className = "", children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: BtnSize; loading?: boolean }) {
  const variants: Record<BtnVariant, string> = {
    primary: "bg-accent text-white hover:bg-accent-hover",
    secondary: "bg-bg-panel text-text-primary border border-border-subtle hover:bg-bg-hover",
    ghost: "text-text-primary hover:bg-bg-hover",
    danger: "bg-danger text-white hover:opacity-90",
  };
  const sizes: Record<BtnSize, string> = {
    sm: "h-9 px-4 text-sm rounded-[var(--radius-pill)]",
    md: "h-11 px-6 text-sm rounded-[var(--radius-pill)]",
    lg: "h-12 px-8 text-base rounded-[var(--radius-pill)]",
  };
  return (
    <button className={`${btnBase} ${variants[variant]} ${sizes[size]} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden /> : null}
      {children}
    </button>
  );
}

export function IconButton({ label, className = "", children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button aria-label={label} className={`inline-flex h-10 w-10 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-bg-hover cursor-pointer disabled:opacity-50 ${className}`} {...props}>{children}</button>
  );
}

export function Field({ label, htmlFor, hint, error, children }: { label: string; htmlFor: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-text-primary">{label}</label>
      {children}
      {error ? <p className="text-sm text-danger" role="alert">{error}</p> : hint ? <p className="text-xs text-text-muted">{hint}</p> : null}
    </div>
  );
}

const inputCls = "h-11 w-full rounded-[var(--radius-md)] border border-border-subtle bg-bg-input px-3.5 text-sm text-text-primary placeholder:text-text-muted focus:border-text-primary focus:outline-none";
export function Input(props: InputHTMLAttributes<HTMLInputElement>) { return <input {...props} className={`${inputCls} ${props.className ?? ""}`} />; }
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea {...props} className={`w-full rounded-[var(--radius-md)] border border-border-subtle bg-bg-input px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-text-primary focus:outline-none ${props.className ?? ""}`} />; }
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) { return <select {...props} className={`${inputCls} cursor-pointer ${props.className ?? ""}`} />; }

export function Badge({ children, tone = "soft" }: { children: ReactNode; tone?: "soft" | "accent" | "dark" | "danger" }) {
  const tones = {
    soft: "bg-bg-panel text-text-secondary border border-border-subtle",
    accent: "bg-accent-soft text-accent border border-accent/20",
    dark: "bg-text-primary text-white",
    danger: "bg-danger text-white",
  };
  return <span className={`inline-flex items-center gap-1 rounded-[var(--radius-pill)] px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-star" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (<StarIcon key={i} size={size} filled={value >= i - 0.25} />))}
    </span>
  );
}

export function Skeleton({ className = "" }: { className?: string }) { return <div className={`skeleton rounded-[var(--radius-md)] ${className}`} aria-hidden />; }

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-border-subtle bg-bg-panel px-6 py-14 text-center">
      <p className="text-lg font-semibold text-text-primary">{title}</p>
      {body ? <p className="max-w-md text-sm text-text-secondary">{body}</p> : null}
      {action}
    </div>
  );
}

export function Toast({ message }: { message: string }) {
  return (
    <div role="status" aria-live="polite" className="animate-fade-up fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-[var(--radius-pill)] bg-text-primary px-5 py-3 text-sm font-medium text-white shadow-lg">{message}</div>
  );
}

export function GradientImage({ hue, hue2, label, className = "" }: { hue: number; hue2: number; label?: string; className?: string }) {
  return (
    <div className={`relative flex items-end justify-start overflow-hidden ${className}`} style={{ background: `linear-gradient(135deg, hsl(${hue} 65% 84%), hsl(${hue2} 60% 70%))`, aspectRatio: "4 / 3" }} aria-hidden>
      <div className="absolute inset-0 opacity-30" style={{ background: `radial-gradient(circle at 30% 20%, hsl(${hue2} 90% 96%), transparent 55%), radial-gradient(circle at 75% 85%, hsl(${hue} 90% 94%), transparent 50%)` }} />
      {label ? <span className="relative m-3 rounded-[var(--radius-pill)] bg-white/85 px-2.5 py-1 text-xs font-medium text-text-primary backdrop-blur-sm">{label}</span> : null}
    </div>
  );
}

export function QtyStepper({ quantity, onChange, max, small = false }: { quantity: number; onChange: (q: number) => void; max?: number; small?: boolean }) {
  const btn = small ? "h-8 w-8" : "h-10 w-10";
  return (
    <div className="inline-flex items-center rounded-[var(--radius-pill)] border border-border-subtle bg-white">
      <button type="button" aria-label="Decrease quantity" className={`${btn} inline-flex items-center justify-center rounded-full hover:bg-bg-hover cursor-pointer`} onClick={() => onChange(Math.max(0, quantity - 1))}>−</button>
      <span className="min-w-8 text-center text-sm font-semibold" aria-live="polite">{quantity}</span>
      <button type="button" aria-label="Increase quantity" className={`${btn} inline-flex items-center justify-center rounded-full hover:bg-bg-hover cursor-pointer disabled:opacity-40`} disabled={max !== undefined && quantity >= max} onClick={() => onChange(Math.min(max ?? 99, quantity + 1))}>+</button>
    </div>
  );
}
