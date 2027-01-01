"use client";

import { Award, Globe2, Landmark } from "lucide-react";
import { Badge, DeskMark, riskTone } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import type { EndReport as EndReportType } from "@/types/game";

export function EndReport({
  report,
  onRestart,
}: {
  report: EndReportType;
  onRestart: () => void;
}) {
  const snap = report.snapshot;
  return (
    <div className="desk-bg min-h-screen px-6 py-10 text-ink">
      <div className="desk-rule mb-8" />
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex items-center gap-3">
          <DeskMark />
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-gold">
            Legacy report
          </p>
        </div>
        <div className="desk-card rounded-2xl border-t-4 border-t-gold p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-medium tracking-tight">{report.title}</h1>
              <p className="mt-2 text-sm text-ink-soft">
                {snap.name} · {snap.company}
              </p>
            </div>
            <div className="rounded-2xl border border-gold/30 bg-gold-soft px-4 py-3 text-right">
              <p className="text-xs text-gold">Score</p>
              <p className="font-mono text-4xl tracking-tight text-ink">{report.score}</p>
              <p className="font-mono text-xs text-ink-soft">/ 100</p>
            </div>
          </div>

          <section className="mt-6">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-teal">
              Final asset and world snapshot
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Snap label="Turns" value={String(snap.turns)} accent="border-l-ink" />
              <Snap label="Final date" value={formatDate(snap.finalDate)} accent="border-l-teal" />
              <Snap label="Time elapsed" value={snap.timeElapsed} accent="border-l-gold" />
              <Snap label="Net worth" value={formatMoney(snap.netWorth)} accent="border-l-teal" />
              <Snap label="Peak net worth" value={formatMoney(snap.peakNetWorth)} accent="border-l-gold" />
              <Snap label="Cash" value={formatMoney(snap.cash)} accent="border-l-teal" />
              <Snap label="Risk" value={snap.risk} accent="border-l-rose" badge={riskTone(snap.risk)} />
              <Snap label="Influence Score" value={String(snap.influenceScore)} accent="border-l-gold" />
              <Snap label="Status" value={snap.status} accent="border-l-ink" />
              <Snap label="Age / nationality" value={`${snap.age} · ${snap.nationality}`} accent="border-l-teal" />
              <Snap
                label="Countries controlled"
                value={snap.countriesControlled.join(", ") || "None"}
                accent="border-l-teal"
              />
              <Snap
                label="Countries impacted"
                value={snap.countriesImpacted.join(", ") || "None"}
                accent="border-l-gold"
              />
              <Snap label="Badges" value={String(snap.achievementsUnlocked)} accent="border-l-gold" />
              <Snap label="Active nodes" value={String(snap.nodesActive)} accent="border-l-teal" />
            </div>
            {snap.deathReason ? (
              <p className="mt-3 rounded-lg border border-rose/30 bg-rose-soft px-3 py-2 text-sm text-rose">
                Death reason: {snap.deathReason}
              </p>
            ) : null}
          </section>

          <section className="mt-6 border-t border-[#ddd4c4] pt-5">
            <div className="flex items-center gap-2">
              <Landmark className="h-4 w-4 text-teal" />
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-teal">
                Personality profile
              </p>
            </div>
            <p className="mt-3 text-sm leading-6 text-ink">{report.personalityProfile}</p>
          </section>

          <section className="mt-6 border-t border-[#ddd4c4] pt-5">
            <div className="flex items-center gap-2">
              <Globe2 className="h-4 w-4 text-gold" />
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-gold">
                Playstyle profile
              </p>
            </div>
            <p className="mt-3 text-sm leading-6 text-ink">{report.playstyleProfile}</p>
          </section>

          <section className="mt-6 border-t border-[#ddd4c4] pt-5">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-ink" />
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-ink">
                Summary of what you did
              </p>
            </div>
            <p className="mt-3 text-sm leading-6 text-ink">{report.summaryOfActions}</p>
          </section>

          <button
            type="button"
            onClick={onRestart}
            className="mt-6 rounded-lg bg-ink px-4 py-3 text-sm font-medium text-white"
          >
            Restart
          </button>
        </div>
      </div>
    </div>
  );
}

function Snap({
  label,
  value,
  accent,
  badge,
}: {
  label: string;
  value: string;
  accent: string;
  badge?: string;
}) {
  return (
    <div className={`rounded-xl border border-[#ddd4c4] border-l-4 bg-[#f7f3ea] px-3 py-3 ${accent}`}>
      <p className="text-xs text-ink-soft">{label}</p>
      {badge ? (
        <Badge className={`mt-1 ${badge}`}>{value}</Badge>
      ) : (
        <p className="mt-1 font-mono text-sm">{value}</p>
      )}
    </div>
  );
}
