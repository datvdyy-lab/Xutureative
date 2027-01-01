"use client";

import { Award, Lock } from "lucide-react";
import { formatDate, formatMoney } from "@/lib/format";
import type { GameState } from "@/types/game";

export function Achievements({ state }: { state: GameState }) {
  return (
    <div className="grid gap-4">
      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
          Executive summary
        </p>
        <p className="mt-3 text-sm leading-6 text-zinc-800">{state.executiveSummary}</p>
      </section>

      <section>
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
          Badges
        </p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {state.achievements.map((item) => (
            <article
              key={item.id}
              className={`rounded-2xl border px-4 py-4 ${
                item.unlocked
                  ? "border-zinc-200 bg-white"
                  : "border-zinc-200 bg-zinc-50 text-zinc-500"
              }`}
            >
              <div className="flex items-center justify-between">
                {item.unlocked ? (
                  <Award className="h-4 w-4 text-zinc-950" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                <span className="font-mono text-[11px]">
                  {item.unlocked ? `T${item.unlockedOnTurn ?? 0}` : "Locked"}
                </span>
              </div>
              <h3 className="mt-3 text-sm font-medium text-zinc-950">{item.title}</h3>
              <p className="mt-1 text-sm leading-6">{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
          Turn timeline
        </p>
        <ol className="mt-4 grid gap-3">
          {[...state.timeline].reverse().map((entry) => (
            <li key={`${entry.turn}-${entry.date}`} className="border-l border-zinc-200 pl-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-xs text-zinc-500">
                  T{entry.turn} · {formatDate(entry.date)}
                </span>
                <span className="text-sm font-medium">{entry.headline}</span>
              </div>
              <p className="mt-1 text-sm leading-6 text-zinc-600">{entry.outcome}</p>
              <p className="mt-1 font-mono text-[11px] text-zinc-400">
                {formatMoney(entry.netWorth)} · risk {entry.risk} · influence {entry.influenceScore}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
