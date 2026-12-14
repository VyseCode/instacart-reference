"use client";
import type { SVGProps } from "react";
function base(props: SVGProps<SVGSVGElement>) {
  return { width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, ...props };
}
export function CartIcon({ size = 24, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><circle cx="9" cy="20" r="1.6" fill="currentColor" stroke="none" /><circle cx="17" cy="20" r="1.6" fill="currentColor" stroke="none" /><path d="M2 3h3l2.6 12.4a1.5 1.5 0 0 0 1.5 1.1h7.9a1.5 1.5 0 0 0 1.5-1.2L20.5 7H6" /></svg>);
}
export function SearchIcon({ size = 20, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>);
}
export function PinIcon({ size = 20, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11Z" /><circle cx="12" cy="10" r="2.6" /></svg>);
}
export function UserIcon({ size = 20, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" /></svg>);
}
export function HeartIcon({ size = 20, filled = false, ...p }: { size?: number; filled?: boolean } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size} fill={filled ? "currentColor" : "none"}><path d="M12 20.5C7 16.5 3 13.3 3 9.3 3 6.4 5.2 4.5 7.7 4.5c1.7 0 3.3.9 4.3 2.4 1-1.5 2.6-2.4 4.3-2.4 2.5 0 4.7 1.9 4.7 4.8 0 4-4 7.2-9 11.2Z" /></svg>);
}
export function StarIcon({ size = 14, filled = false, ...p }: { size?: number; filled?: boolean } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size} fill={filled ? "currentColor" : "none"} strokeWidth={1.5}><path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.2 9.4l6.1-.8L12 3Z" /></svg>);
}
export function PlusIcon({ size = 18, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><path d="M12 5v14M5 12h14" /></svg>);
}
export function MinusIcon({ size = 18, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><path d="M5 12h14" /></svg>);
}
export function XIcon({ size = 20, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><path d="M6 6l12 12M18 6 6 18" /></svg>);
}
export function ChevronDownIcon({ size = 18, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><path d="m6 9 6 6 6-6" /></svg>);
}
export function ChevronRightIcon({ size = 18, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><path d="m9 6 6 6-6 6" /></svg>);
}
export function ClockIcon({ size = 18, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>);
}
export function TruckIcon({ size = 20, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><path d="M2 6h12v10H2zM14 10h4l3 3v3h-7" /><circle cx="6.5" cy="18" r="1.8" /><circle cx="17" cy="18" r="1.8" /></svg>);
}
export function ShieldIcon({ size = 20, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><path d="M12 3 5 5.5v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10v-5L12 3Z" /><path d="m9 12 2 2 4-4" /></svg>);
}
export function TagIcon({ size = 18, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Z" /><circle cx="8" cy="8" r="1.4" fill="currentColor" stroke="none" /></svg>);
}
export function ListIcon({ size = 20, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></svg>);
}
export function BookIcon({ size = 20, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5v13Z" /><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /></svg>);
}
export function TrashIcon({ size = 18, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" /></svg>);
}
export function CheckIcon({ size = 18, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><path d="m4 12.5 5 5L20 6.5" /></svg>);
}
export function ZapIcon({ size = 18, ...p }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (<svg {...base(p)} width={size} height={size}><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" /></svg>);
}
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="8" fill="#ffffff" />
      <path d="M7 9h3l2.2 11.2a1.6 1.6 0 0 0 1.6 1.3h6.6a1.6 1.6 0 0 0 1.6-1.3L23.6 12H10" fill="none" stroke="#0aad0a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="13" cy="25" r="1.8" fill="#0aad0a" /><circle cx="20" cy="25" r="1.8" fill="#0aad0a" />
    </svg>
  );
}
