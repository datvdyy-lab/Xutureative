import type { ReactNode } from "react";
import type { OptionRiskTag, RiskLevel, RouteStatus } from "@/types/game";

export function riskTone(risk: RiskLevel | OptionRiskTag | string): string {
  if (risk === "Low") return "bg-teal-soft text-teal border-teal/30";
  if (risk === "Moderate" || risk === "Medium") return "bg-gold-soft text-gold border-gold/30";
  if (risk === "High") return "bg-[#f3e0c8] text-[#8a4b12] border-[#8a4b12]/25";
  return "bg-rose-soft text-rose border-rose/30";
}

export function routeTone(status: RouteStatus): string {
  if (status === "active") return "border-l-teal";
  if (status === "disrupted") return "border-l-gold";
  return "border-l-rose";
}

export function deltaTone(direction: "up" | "down" | "flat"): string {
  if (direction === "up") return "bg-teal-soft text-teal border-teal/25";
  if (direction === "down") return "bg-rose-soft text-rose border-rose/25";
  return "bg-[#efeae0] text-ink-soft border-[#ddd4c4]";
}

export function Badge({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${className}`}>
      {children}
    </span>
  );
}

export function DeskMark() {
  return (
    <svg viewBox="0 0 36 36" className="h-9 w-9" aria-hidden="true">
      <rect x="1" y="1" width="34" height="34" rx="8" fill="#12202b" />
      <path d="M8 24 L18 8 L28 24" fill="none" stroke="#d7efed" strokeWidth="2" />
      <circle cx="18" cy="22" r="3.2" fill="#a67c2d" />
    </svg>
  );
}
