"use client";

import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { Map, ScrollText, Trophy } from "lucide-react";
import { Achievements } from "@/components/Achievements";
import { CommandCenter } from "@/components/CommandCenter";
import { EndReport } from "@/components/EndReport";
import { StartScreen } from "@/components/StartScreen";
import { WorldMap } from "@/components/WorldMap";
import { Badge, DeskMark, riskTone } from "@/components/ui";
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
  const [tab, setTab] = useState<Tab>("command");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      saveSession(payload.state, null);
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
      saveSession(payload.state, payload.report);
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
      saveSession(payload.state, null);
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
      <div className="desk-bg flex min-h-screen items-center justify-center text-sm text-ink-soft">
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
    <div className="desk-bg min-h-screen text-ink">
      <div className="desk-rule" />
      <header className="border-b border-[#ddd4c4] bg-paper/90">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <DeskMark />
            <div>
              <p className="text-sm font-medium tracking-tight">Xutureative</p>
              <p className="text-xs text-ink-soft">
                {state.company?.name ?? "Private desk"} · {state.name}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border-[#ddd4c4] bg-[#f7f3ea] text-ink-soft">{formatDate(state.date)}</Badge>
            <Badge className="border-teal/25 bg-teal-soft text-teal">{titleCase(state.status)}</Badge>
            <Badge className="border-gold/25 bg-gold-soft text-gold">{formatMoney(state.netWorth)}</Badge>
            <Badge className={riskTone(state.risk)}>Risk {state.risk}</Badge>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={reset}
              className="rounded-lg border border-[#ddd4c4] bg-paper px-3 py-2 text-xs text-ink-soft"
            >
              Reset
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => finish(state, state.status === "dead" ? "dead" : "ended")}
              className="rounded-lg bg-ink px-3 py-2 text-xs font-medium text-white disabled:bg-[#cfc6b6]"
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
          <MetaNote meta={state.meta} busy={busy} />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-6">
        {error ? (
          <p className="mb-4 rounded-lg border border-rose/30 bg-rose-soft px-3 py-2 text-sm text-rose">
            {error}
          </p>
        ) : null}
        {state.status === "dead" && state.deathReason ? (
          <p className="mb-4 rounded-lg border border-rose/30 bg-rose-soft px-3 py-2 text-sm text-rose">
            {state.deathReason}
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
        active ? "bg-teal text-white" : "text-ink-soft hover:bg-paper"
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
  meta: GameState["meta"];
  busy: boolean;
}) {
  if (busy) {
    return <p className="font-mono text-[11px] text-gold">Desk working</p>;
  }
  if (meta.mock) {
    return <p className="font-mono text-[11px] text-gold">Offline desk · sample outcomes</p>;
  }
  if (meta.fallbackTriggered) {
    return (
      <p className="font-mono text-[11px] text-rose">
        Fallback model · {meta.modelUsed}
      </p>
    );
  }
  return <p className="font-mono text-[11px] text-teal">{meta.modelUsed}</p>;
}
