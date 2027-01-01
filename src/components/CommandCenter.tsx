"use client";

import { useState } from "react";
import {
  Banknote,
  Clock3,
  Landmark,
  Shield,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { Badge, deltaTone, riskTone } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import type { GameState, TurnAction } from "@/types/game";

const STATS = [
  { key: "netWorth", label: "Net worth", icon: Wallet, accent: "border-l-teal" },
  { key: "peakNetWorth", label: "Peak net worth", icon: TrendingUp, accent: "border-l-gold" },
  { key: "cash", label: "Cash", icon: Banknote, accent: "border-l-teal" },
  { key: "influenceScore", label: "Influence Score", icon: Landmark, accent: "border-l-gold" },
  { key: "risk", label: "Risk", icon: Shield, accent: "border-l-rose" },
  { key: "reputation", label: "Reputation", icon: Users, accent: "border-l-teal" },
  { key: "stability", label: "Stability", icon: Sparkles, accent: "border-l-gold" },
  { key: "timeElapsed", label: "Time elapsed", icon: Clock3, accent: "border-l-ink" },
] as const;

export function CommandCenter({
  state,
  busy,
  onAct,
}: {
  state: GameState;
  busy: boolean;
  onAct: (action: TurnAction) => void;
}) {
  const [order, setOrder] = useState("");
  const report = state.latestReport;
  const values: Record<(typeof STATS)[number]["key"], string> = {
    netWorth: formatMoney(state.netWorth),
    peakNetWorth: formatMoney(state.peakNetWorth),
    cash: formatMoney(state.cash),
    influenceScore: String(state.influenceScore),
    risk: state.risk,
    reputation: String(state.reputation),
    stability: String(state.stability),
    timeElapsed: state.timeElapsed,
  };

  return (
    <div className="grid gap-4">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.key} className={`desk-card rounded-2xl border-l-4 px-4 py-3 ${stat.accent}`}>
              <div className="flex items-center justify-between">
                <p className="text-xs text-ink-soft">{stat.label}</p>
                <Icon className="h-3.5 w-3.5 text-teal" />
              </div>
              <p className="mt-1 font-mono text-lg tracking-tight">{values[stat.key]}</p>
            </div>
          );
        })}
      </section>

      <section className="desk-card rounded-2xl border-t-4 border-t-teal p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-teal">
            Newspaper briefing
          </p>
          <Badge className={riskTone(state.risk)}>Risk {state.risk}</Badge>
        </div>
        <h2 className="mt-3 text-2xl font-medium tracking-tight">{report.headline}</h2>
        <p className="mt-2 font-mono text-xs text-ink-soft">
          {formatDate(state.date)} · {state.timeElapsed} elapsed
        </p>
        <p className="mt-4 text-sm leading-6 text-ink">{report.summary}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {report.deltas.map((delta) => (
            <Badge key={`${delta.label}-${delta.value}`} className={deltaTone(delta.direction)}>
              {delta.label} {delta.value}
            </Badge>
          ))}
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {report.sections.map((section, index) => (
            <article
              key={section.title}
              className={`rounded-xl border border-[#ddd4c4] bg-[#f7f3ea] p-3 border-l-4 ${
                index === 0 ? "border-l-teal" : index === 1 ? "border-l-gold" : "border-l-rose"
              }`}
            >
              <h3 className="text-sm font-medium">{section.title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{section.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-gold">
          Courses of action
        </p>
        <p className="mt-1 text-sm text-ink-soft">Exactly four options from the desk.</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {state.options.slice(0, 4).map((option) => (
            <button
              key={option.id}
              type="button"
              disabled={busy || state.status !== "playing"}
              onClick={() => onAct({ type: "option", optionId: option.id })}
              className={`desk-card rounded-2xl border-l-4 p-4 text-left hover:border-teal disabled:opacity-60 ${
                option.riskTag === "Low"
                  ? "border-l-teal"
                  : option.riskTag === "Medium"
                    ? "border-l-gold"
                    : option.riskTag === "High"
                      ? "border-l-[#8a4b12]"
                      : "border-l-rose"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-medium">{option.title}</h3>
                <Badge className={riskTone(option.riskTag)}>{option.riskTag}</Badge>
              </div>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{option.description}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="desk-card rounded-2xl border-l-4 border-l-gold p-5">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-gold">
          Custom executive order
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          Text in parentheses is treated as a meta or rule modifier.
        </p>
        <textarea
          value={order}
          onChange={(event) => setOrder(event.target.value)}
          rows={4}
          placeholder="Stabilize the Santos lane this month (quietly, through counsel)."
          className="mt-3 w-full rounded-xl border border-[#ddd4c4] bg-[#f7f3ea] px-3 py-3 text-sm outline-none focus:border-teal"
        />
        <button
          type="button"
          disabled={busy || !order.trim() || state.status !== "playing"}
          onClick={() => {
            onAct({ type: "custom", text: order.trim() });
            setOrder("");
          }}
          className="mt-3 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white disabled:bg-[#cfc6b6]"
        >
          Issue order
        </button>
      </section>
    </div>
  );
}
