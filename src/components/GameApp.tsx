"use client";

import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { Map, ScrollText, Trophy } from "lucide-react";
import { Achievements } from "@/components/Achievements";
import { CommandCenter } from "@/components/CommandCenter";
import { EndReport } from "@/components/EndReport";
import { StartScreen } from "@/components/StartScreen";
import { WorldMap } from "@/components/WorldMap";
import { formatDate, formatMoney, titleCase } from "@/lib/format";
import {
  clearSession,
  getServerSessionSnapshot,
  getSessionSnapshot,
  parseSession,
  saveSession,
  subscribeSession,
} from "@/lib/storage";
import type {
  EndResponse,
  GameState,
  InitRequest,
  InitResponse,
  TurnAction,
  TurnResponse,
} from "@/types/game";

type Tab = "map" | "command" | "achievements";

export function GameApp() {
  const raw = useSyncExternalStore(
    subscribeSession,
    getSessionSnapshot,
    getServerSessionSnapshot,
  );
  const hydrated = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
  const session = useMemo(() => parseSession(raw), [raw]);
  const state = session?.state ?? null;
  const report = session?.report ?? null;
  const meta = session?.meta ?? null;
  const [tab, setTab] = useState<Tab>("command");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const statusLabel = useMemo(() => {
    if (!state) return "";
    return titleCase(state.status);
  }, [state]);

  async function start(request: InitRequest) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
      const payload = (await response.json()) as InitResponse & { error?: string };
      if (!response.ok) throw new Error(payload.error || "Could not open the desk");
      saveSession(payload.state, null, payload.meta);
      setTab("command");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open the desk");
    } finally {
      setBusy(false);
    }
  }

  async function finish(current: GameState, reason: "ended" | "dead") {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/end", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: current, reason }),
      });
      const payload = (await response.json()) as EndResponse & { error?: string };
      if (!response.ok) throw new Error(payload.error || "Could not close the desk");
      saveSession(payload.state, payload.report, payload.meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not close the desk");
    } finally {
      setBusy(false);
    }
  }

  async function act(action: TurnAction) {
    if (!state) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state, action }),
      });
      const payload = (await response.json()) as TurnResponse & { error?: string };
      if (!response.ok) throw new Error(payload.error || "Turn failed");
      saveSession(payload.state, null, payload.meta);
      if (payload.state.status === "dead") {
        await finish(payload.state, "dead");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Turn failed");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    clearSession();
    setError(null);
    setTab("command");
  }

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f7f5] text-sm text-zinc-500">
        Restoring the desk
      </div>
    );
  }

  if (report && state) {
    return <EndReport report={report} onRestart={reset} />;
  }

  if (!state) {
    return <StartScreen busy={busy} error={error} onStart={start} />;
  }

  return (
    <div className="min-h-screen bg-[#f7f7f5] text-zinc-950">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-sm font-medium tracking-tight">Xutureative</p>
            <p className="text-xs text-zinc-500">
              {state.player.empireName} · {state.player.name}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-zinc-600">
            <span>{formatDate(state.date)}</span>
            <span>{statusLabel}</span>
            <span>{formatMoney(state.stats.netWorth)}</span>
            <span>Risk {state.stats.risk}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={reset}
              className="rounded-lg border border-zinc-200 px-3 py-2 text-xs text-zinc-600"
            >
              Reset
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => finish(state, state.status === "dead" ? "dead" : "ended")}
              className="rounded-lg bg-zinc-950 px-3 py-2 text-xs font-medium text-white disabled:bg-zinc-300"
            >
              End Simulation
            </button>
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 pb-3">
          <nav className="flex gap-1">
            <TabButton active={tab === "map"} onClick={() => setTab("map")} icon={<Map className="h-3.5 w-3.5 shrink-0" />} label="Map" />
            <TabButton active={tab === "command"} onClick={() => setTab("command")} icon={<ScrollText className="h-3.5 w-3.5 shrink-0" />} label="Command Center" />
            <TabButton active={tab === "achievements"} onClick={() => setTab("achievements")} icon={<Trophy className="h-3.5 w-3.5 shrink-0" />} label="Achievements" />
          </nav>
          <MetaNote meta={meta} busy={busy} />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-6">
        {error ? (
          <p className="mb-4 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700">
            {error}
          </p>
        ) : null}
        {tab === "map" ? <WorldMap state={state} /> : null}
        {tab === "command" ? (
          <CommandCenter state={state} busy={busy} onAct={act} />
        ) : null}
        {tab === "achievements" ? <Achievements state={state} /> : null}
      </main>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm ${
        active ? "bg-zinc-950 text-white" : "text-zinc-600 hover:bg-white"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function MetaNote({
  meta,
  busy,
}: {
  meta: { mock: boolean; usedFallback: boolean; model: string | null } | null;
  busy: boolean;
}) {
  if (busy) {
    return <p className="font-mono text-[11px] text-zinc-400">Desk working</p>;
  }
  if (!meta) return null;
  if (meta.mock) {
    return <p className="font-mono text-[11px] text-zinc-400">Offline desk · sample outcomes</p>;
  }
  if (meta.usedFallback) {
    return (
      <p className="font-mono text-[11px] text-zinc-400">
        Fallback model · {meta.model}
      </p>
    );
  }
  return <p className="font-mono text-[11px] text-zinc-400">{meta.model}</p>;
}
