"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Landmark } from "lucide-react";
import { DIFFICULTIES, WEALTH_TIERS } from "@/lib/constants";
import type { Difficulty, InitRequest, StartMode, WealthTier } from "@/types/game";

const MODES: { id: StartMode; label: string; blurb: string }[] = [
  {
    id: "custom",
    label: "Custom",
    blurb: "Name the principal, the house, the seat, and the opening capital.",
  },
  {
    id: "modified",
    label: "Modified",
    blurb: "Choose a prepared station: Regular, Rich, Wealthy, or Top Class.",
  },
  {
    id: "random",
    label: "Random",
    blurb: "The desk assigns a seat, a house, and a starting book.",
  },
];

export function StartScreen({
  busy,
  error,
  onStart,
}: {
  busy: boolean;
  error: string | null;
  onStart: (request: InitRequest) => void;
}) {
  const [mode, setMode] = useState<StartMode>("modified");
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [wealthTier, setWealthTier] = useState<WealthTier>("rich");
  const [name, setName] = useState("Alex Renner");
  const [empireName, setEmpireName] = useState("Renner House");
  const [homeCity, setHomeCity] = useState("Singapore");
  const [homeCountry, setHomeCountry] = useState("Singapore");
  const [background, setBackground] = useState(
    "A private principal assembling trade, capital, and political cover.",
  );
  const [startingCapital, setStartingCapital] = useState("12000000");

  const canStart = Boolean(difficulty) && !busy;
  const request = useMemo<InitRequest | null>(() => {
    if (!difficulty) return null;
    return {
      mode,
      difficulty,
      wealthTier: mode === "modified" ? wealthTier : undefined,
      custom:
        mode === "custom"
          ? {
              name,
              empireName,
              homeCity,
              homeCountry,
              background,
              startingCapital: Number(startingCapital) || 0,
            }
          : undefined,
    };
  }, [
    background,
    difficulty,
    empireName,
    homeCity,
    homeCountry,
    mode,
    name,
    startingCapital,
    wealthTier,
  ]);

  return (
    <div className="min-h-screen bg-[#f7f7f5] text-zinc-950">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-10">
        <header className="mb-10 flex items-center justify-between border-b border-zinc-200 pb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-zinc-200 bg-white">
              <Landmark className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-medium tracking-tight">Xutureative</p>
              <p className="text-xs text-zinc-500">Geopolitical and commercial desk</p>
            </div>
          </div>
          <p className="font-mono text-xs text-zinc-500">Light desk · local session</p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <section>
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
              Opening mandate
            </p>
            <h1 className="max-w-xl text-4xl font-medium tracking-tight text-zinc-950">
              Take the chair. Keep a realistic book.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-zinc-600">
              Xutureative is an open-ended empire simulation. Each turn returns a
              structured brief, four courses of action, and a map of the house.
              Obstacles stay real even when the opening capital is large.
            </p>

            <div className="mt-8 grid gap-3">
              {MODES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`rounded-xl border px-4 py-4 text-left transition ${
                    mode === item.id
                      ? "border-zinc-950 bg-white"
                      : "border-zinc-200 bg-white/70 hover:border-zinc-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{item.label}</span>
                    {mode === item.id ? (
                      <span className="font-mono text-[11px] text-zinc-500">Selected</span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-zinc-500">{item.blurb}</p>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-zinc-200 bg-white p-5">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
              Difficulty
            </p>
            <div className="mt-3 grid gap-2">
              {(Object.keys(DIFFICULTIES) as Difficulty[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDifficulty(key)}
                  className={`rounded-lg border px-3 py-3 text-left ${
                    difficulty === key
                      ? "border-zinc-950 bg-zinc-950 text-white"
                      : "border-zinc-200 bg-zinc-50 text-zinc-900"
                  }`}
                >
                  <div className="text-sm font-medium">{DIFFICULTIES[key].label}</div>
                  <div
                    className={`mt-1 text-xs ${
                      difficulty === key ? "text-zinc-300" : "text-zinc-500"
                    }`}
                  >
                    {DIFFICULTIES[key].blurb}
                  </div>
                </button>
              ))}
            </div>

            {mode === "modified" ? (
              <div className="mt-6">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
                  Station
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {(Object.keys(WEALTH_TIERS) as WealthTier[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setWealthTier(key)}
                      className={`rounded-lg border px-3 py-3 text-left ${
                        wealthTier === key
                          ? "border-zinc-950 bg-white"
                          : "border-zinc-200 bg-zinc-50"
                      }`}
                    >
                      <div className="text-sm font-medium">{WEALTH_TIERS[key].label}</div>
                      <div className="mt-1 font-mono text-[11px] text-zinc-500">
                        {WEALTH_TIERS[key].capital.toLocaleString("en-US")}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {mode === "custom" ? (
              <div className="mt-6 grid gap-3">
                <Field label="Principal" value={name} onChange={setName} />
                <Field label="House" value={empireName} onChange={setEmpireName} />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Home city" value={homeCity} onChange={setHomeCity} />
                  <Field label="Country" value={homeCountry} onChange={setHomeCountry} />
                </div>
                <Field
                  label="Starting capital"
                  value={startingCapital}
                  onChange={setStartingCapital}
                  mono
                />
                <label className="grid gap-1 text-xs text-zinc-500">
                  Background
                  <textarea
                    value={background}
                    onChange={(event) => setBackground(event.target.value)}
                    rows={3}
                    className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-950 outline-none focus:border-zinc-400"
                  />
                </label>
              </div>
            ) : null}

            {error ? (
              <p className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
                {error}
              </p>
            ) : null}

            <button
              type="button"
              disabled={!canStart || !request}
              onClick={() => request && onStart(request)}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-950 px-4 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-zinc-300"
            >
              {busy ? "Opening the desk" : "Begin simulation"}
              <ArrowRight className="h-4 w-4" />
            </button>
            {!difficulty ? (
              <p className="mt-2 text-center text-xs text-zinc-500">
                Select a difficulty to continue.
              </p>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  mono,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  mono?: boolean;
}) {
  return (
    <label className="grid gap-1 text-xs text-zinc-500">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-950 outline-none focus:border-zinc-400 ${
          mono ? "font-mono" : ""
        }`}
      />
    </label>
  );
}
