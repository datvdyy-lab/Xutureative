"use client";

import { Award, Flag, Lock, ShieldAlert, Trophy } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { GameState } from "@/types/game";

export function Achievements({ state }: { state: GameState }) {
  const summary = state.achievementsSummary;
  return (
    <div className="grid gap-4">
      <section className="desk-card rounded-2xl border-l-4 border-l-teal p-5">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-teal" />
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-teal">
            Current Empire Summary
          </p>
        </div>
        <p className="mt-3 text-sm leading-6 text-ink">{summary.currentEmpireSummary}</p>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <ListCard title="Major Milestones" items={summary.majorMilestones} accent="border-l-gold" icon={Flag} />
        <ListCard title="Key Turning Points" items={summary.keyTurningPoints} accent="border-l-teal" icon={Award} />
        <ListCard title="Active Threats" items={summary.activeThreats} accent="border-l-rose" icon={ShieldAlert} />
      </div>

      <section>
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-gold">
          Badges
        </p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {state.achievements.map((item) => (
            <article
              key={item.id}
              className={`desk-card rounded-2xl border-l-4 px-4 py-4 ${
                item.unlocked ? "border-l-gold" : "border-l-[#cfc6b6] text-ink-soft"
              }`}
            >
              <div className="flex items-center justify-between">
                {item.unlocked ? (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-soft">
                    <Award className="h-4 w-4 text-gold" />
                  </span>
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#efeae0]">
                    <Lock className="h-4 w-4" />
                  </span>
                )}
                <span className="font-mono text-[11px]">
                  {item.unlocked ? `T${item.unlockedOnTurn ?? 0}` : "Locked"}
                </span>
              </div>
              <h3 className="mt-3 text-sm font-medium text-ink">{item.title}</h3>
              <p className="mt-1 text-sm leading-6">{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="desk-card rounded-2xl border-t-4 border-t-ink p-5">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-ink">
          Turn timeline
        </p>
        <ol className="mt-4 grid gap-3">
          {[...state.timeline].reverse().map((entry) => (
            <li key={`${entry.turn}-${entry.date}`} className="border-l-2 border-teal pl-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-teal-soft px-2 py-0.5 font-mono text-xs text-teal">
                  T{entry.turn} · {formatDate(entry.date)}
                </span>
                <span className="text-sm font-medium">{entry.headline}</span>
              </div>
              <p className="mt-1 text-sm text-ink">Action taken: {entry.actionTaken}</p>
              <p className="mt-1 text-sm leading-6 text-ink-soft">{entry.outcome}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function ListCard({
  title,
  items,
  accent,
  icon: Icon,
}: {
  title: string;
  items: string[];
  accent: string;
  icon: typeof Flag;
}) {
  return (
    <section className={`desk-card rounded-2xl border-l-4 p-4 ${accent}`}>
      <div className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 text-ink-soft" />
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-ink-soft">{title}</p>
      </div>
      <ul className="mt-3 grid gap-2">
        {items.map((item) => (
          <li key={item} className="text-sm leading-6 text-ink">
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
