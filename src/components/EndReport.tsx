"use client";

import { formatDate, formatMoney } from "@/lib/format";
import type { EndReport as EndReportType } from "@/types/game";

export function EndReport({
  report,
  onRestart,
}: {
  report: EndReportType;
  onRestart: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#f7f7f5] px-6 py-10 text-zinc-950">
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
          Legacy report
        </p>
        <div className="mt-4 rounded-2xl border border-zinc-200 bg-white p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-medium tracking-tight">{report.title}</h1>
              <p className="mt-2 text-sm text-zinc-500">
                {report.snapshot.principal} · {report.snapshot.empireName}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-zinc-500">Score</p>
              <p className="font-mono text-4xl tracking-tight">{report.score}</p>
              <p className="font-mono text-xs text-zinc-400">/ 100</p>
            </div>
          </div>

          <section className="mt-6">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
              Snapshot
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Snap label="Turns" value={String(report.snapshot.turns)} />
            <Snap label="Final date" value={formatDate(report.snapshot.finalDate)} />
            <Snap label="Net worth" value={formatMoney(report.snapshot.netWorth)} />
            <Snap label="Influence" value={String(report.snapshot.influenceScore)} />
            <Snap label="Risk" value={String(report.snapshot.risk)} />
            <Snap label="Status" value={report.snapshot.status} />
            <Snap
              label="Badges"
              value={String(report.snapshot.achievementsUnlocked)}
            />
            <Snap
              label="Nodes held"
              value={String(report.snapshot.nodesControlled)}
            />
            </div>
          </section>

          <section className="mt-6 border-t border-zinc-200 pt-5">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
              Personality profile
            </p>
            <p className="mt-3 text-sm leading-6 text-zinc-800">
              {report.personalityProfile}
            </p>
          </section>

          <section className="mt-6 border-t border-zinc-200 pt-5">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
              Recap
            </p>
            <p className="mt-3 text-sm leading-6 text-zinc-800">{report.recap}</p>
          </section>

          <section className="mt-6 border-t border-zinc-200 pt-5">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
              Highlights
            </p>
            <ul className="mt-3 grid gap-2">
              {report.highlights.map((item) => (
                <li key={item} className="rounded-lg border border-zinc-200 px-3 py-2 text-sm">
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <button
            type="button"
            onClick={onRestart}
            className="mt-6 rounded-lg bg-zinc-950 px-4 py-3 text-sm font-medium text-white"
          >
            Restart
          </button>
        </div>
      </div>
    </div>
  );
}

function Snap({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-1 font-mono text-sm">{value}</p>
    </div>
  );
}
