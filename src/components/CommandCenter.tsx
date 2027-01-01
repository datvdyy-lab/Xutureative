"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/format";
import type { GameState, TurnAction } from "@/types/game";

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

  return (
    <div className="grid gap-4">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Net worth" value={formatMoney(state.stats.netWorth)} />
        <Stat label="Cash" value={formatMoney(state.stats.cash)} />
        <Stat label="Influence" value={String(state.stats.influenceScore)} />
        <Stat label="Risk" value={String(state.stats.risk)} />
        <Stat label="Reputation" value={String(state.stats.reputation)} />
        <Stat label="Stability" value={String(state.stats.stability)} />
        <Stat label="Public standing" value={String(state.stats.publicStanding)} />
        <Stat label="Monthly revenue" value={formatMoney(state.stats.monthlyRevenue)} />
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
          Situation
        </p>
        <p className="mt-3 text-sm leading-6 text-zinc-800">{state.situation}</p>
        <div className="mt-5 border-t border-zinc-200 pt-4">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
            Latest outcome
          </p>
          <p className="mt-3 text-sm leading-6 text-zinc-800">{state.latestOutcome}</p>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-end justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
              Courses of action
            </p>
            <p className="mt-1 text-sm text-zinc-500">Exactly four options from the desk.</p>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {state.options.slice(0, 4).map((option) => (
            <button
              key={option.id}
              type="button"
              disabled={busy || state.status !== "active"}
              onClick={() => onAct({ type: "option", optionId: option.id })}
              className="rounded-2xl border border-zinc-200 bg-white p-4 text-left transition hover:border-zinc-400 disabled:opacity-60"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-medium">{option.title}</h3>
                <span className="font-mono text-[11px] uppercase text-zinc-500">
                  {option.projectedRisk}
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-zinc-600">{option.summary}</p>
              <p className="mt-3 font-mono text-[11px] uppercase tracking-wide text-zinc-400">
                {option.posture}
              </p>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
          Custom executive order
        </p>
        <p className="mt-2 text-sm text-zinc-500">
          Write the order in plain language. Text in parentheses is treated as a
          meta or rule modifier, for example timing, secrecy, or legal constraint.
        </p>
        <textarea
          value={order}
          onChange={(event) => setOrder(event.target.value)}
          rows={4}
          placeholder="Stabilize the Santos lane this month (quietly, through counsel)."
          className="mt-3 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 text-sm outline-none focus:border-zinc-400"
        />
        <button
          type="button"
          disabled={busy || !order.trim() || state.status !== "active"}
          onClick={() => {
            onAct({ type: "custom", text: order.trim() });
            setOrder("");
          }}
          className="mt-3 rounded-lg bg-zinc-950 px-4 py-2 text-sm font-medium text-white disabled:bg-zinc-300"
        >
          Issue order
        </button>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white px-4 py-3">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-1 font-mono text-lg tracking-tight">{value}</p>
    </div>
  );
}
