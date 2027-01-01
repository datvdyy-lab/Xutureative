"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Dices,
  Layers3,
  PenLine,
  Shield,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { DIFFICULTIES, WEALTH_TIERS } from "@/lib/constants";
import { formatRange } from "@/lib/format";
import type { Difficulty, InitRequest, StartMode, WealthTier } from "@/types/game";
import { DeskMark } from "@/components/ui";

const MODES: {
  id: StartMode;
  label: string;
  blurb: string;
  icon: typeof PenLine;
  accent: string;
}[] = [
  {
    id: "custom",
    label: "Custom",
    blurb: "Name, age, nationality, background, wealth, company, and personal goals.",
    icon: PenLine,
    accent: "border-l-teal",
  },
  {
    id: "modified",
    label: "Modified",
    blurb: "Choose Regular, Rich, Wealthy, or Top Class within the stated wealth range.",
    icon: Layers3,
    accent: "border-l-gold",
  },
  {
    id: "random",
    label: "Random",
    blurb: "The desk assigns a seat, a house, and a starting book.",
    icon: Dices,
    accent: "border-l-rose",
  },
];

const DIFFICULTY_ICON = {
  easy: ShieldCheck,
  moderate: Shield,
  hard: ShieldAlert,
} as const;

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
  const [age, setAge] = useState("38");
  const [nationality, setNationality] = useState("Singapore");
  const [startingCountry, setStartingCountry] = useState("Singapore");
  const [backgroundStory, setBackgroundStory] = useState(
    "A private principal assembling trade, capital, and political cover.",
  );
  const [startingWealth, setStartingWealth] = useState("2000000");
  const [companyName, setCompanyName] = useState("Renner House");
  const [industry, setIndustry] = useState("Trade and logistics");
  const [personalGoals, setPersonalGoals] = useState(
    "Keep the book solvent and open one reliable overseas hub.",
  );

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
              age: Number(age) || 38,
              nationality,
              startingCountry,
              backgroundStory,
              startingWealth: Number(startingWealth) || 0,
              companyName,
              industry,
              personalGoals,
            }
          : undefined,
    };
  }, [
    age,
    backgroundStory,
    companyName,
    difficulty,
    industry,
    mode,
    name,
    nationality,
    personalGoals,
    startingCountry,
    startingWealth,
    wealthTier,
  ]);

  return (
    <div className="desk-bg min-h-screen text-ink">
      <div className="desk-rule" />
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-10">
        <header className="mb-10 flex items-center justify-between border-b border-[#ddd4c4] pb-6">
          <div className="flex items-center gap-3">
            <DeskMark />
            <div>
              <p className="text-sm font-medium tracking-tight">Xutureative</p>
              <p className="text-xs text-ink-soft">Geopolitical and commercial desk</p>
            </div>
          </div>
          <p className="rounded-full border border-teal/20 bg-teal-soft px-3 py-1 font-mono text-[11px] text-teal">
            Light desk · local session
          </p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <section>
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-teal">
              Opening mandate
            </p>
            <h1 className="max-w-xl text-4xl font-medium tracking-tight">
              Take the chair. Keep a realistic book.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-ink-soft">
              Each turn returns a newspaper briefing, four courses of action, and a
              map of the house. Obstacles stay real even when the opening capital is large.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-2">
              <Mark label="House" tone="bg-ink" />
              <Mark label="Lanes" tone="bg-teal" />
              <Mark label="Risk" tone="bg-gold" />
            </div>
            <div className="mt-8 grid gap-3">
              {MODES.map((item) => {
                const Icon = item.icon;
                const selected = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMode(item.id)}
                    className={`desk-card rounded-xl border-l-4 px-4 py-4 text-left ${item.accent} ${
                      selected ? "ring-1 ring-ink/20" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-sm font-medium">
                        <Icon className="h-4 w-4 text-teal" />
                        {item.label}
                      </span>
                      {selected ? (
                        <span className="rounded-full bg-teal-soft px-2 py-0.5 font-mono text-[11px] text-teal">
                          Selected
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm text-ink-soft">{item.blurb}</p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="desk-card min-w-0 overflow-hidden rounded-2xl border-t-4 border-t-gold p-5">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-gold">
              Difficulty
            </p>
            <div className="mt-3 grid gap-2">
              {(Object.keys(DIFFICULTIES) as Difficulty[]).map((key) => {
                const Icon = DIFFICULTY_ICON[key];
                const selected = difficulty === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDifficulty(key)}
                    className={`rounded-lg border px-3 py-3 text-left ${
                      selected
                        ? key === "easy"
                          ? "border-teal bg-teal text-white"
                          : key === "moderate"
                            ? "border-gold bg-gold text-white"
                            : "border-rose bg-rose text-white"
                        : "border-[#ddd4c4] bg-[#f7f3ea]"
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Icon className="h-4 w-4" />
                      {DIFFICULTIES[key].label}
                    </div>
                    <div className={`mt-1 text-xs ${selected ? "text-white/80" : "text-ink-soft"}`}>
                      {DIFFICULTIES[key].blurb}
                    </div>
                  </button>
                );
              })}
            </div>

            {mode === "modified" ? (
              <div className="mt-6">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-gold">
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
                          ? "border-gold bg-gold-soft"
                          : "border-[#ddd4c4] bg-[#f7f3ea]"
                      }`}
                    >
                      <div className="text-sm font-medium">{WEALTH_TIERS[key].label}</div>
                      <div className="mt-1 font-mono text-[11px] text-ink-soft">
                        {formatRange(WEALTH_TIERS[key].min, WEALTH_TIERS[key].max)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {mode === "custom" ? (
              <div className="mt-6 grid gap-3">
                <Field label="Name" value={name} onChange={setName} />
                <div className="grid min-w-0 grid-cols-2 gap-3">
                  <Field label="Age" value={age} onChange={setAge} mono />
                  <Field label="Nationality" value={nationality} onChange={setNationality} />
                </div>
                <Field
                  label="Starting Country"
                  value={startingCountry}
                  onChange={setStartingCountry}
                />
                <Field
                  label="Starting Assets/Wealth"
                  value={startingWealth}
                  onChange={setStartingWealth}
                  mono
                />
                <div className="grid min-w-0 grid-cols-2 gap-3">
                  <Field label="Company Name (optional)" value={companyName} onChange={setCompanyName} />
                  <Field label="Industry (optional)" value={industry} onChange={setIndustry} />
                </div>
                <Area label="Background Story" value={backgroundStory} onChange={setBackgroundStory} />
                <Area label="Personal Goals" value={personalGoals} onChange={setPersonalGoals} />
              </div>
            ) : null}

            {error ? (
              <p className="mt-4 rounded-lg border border-rose/30 bg-rose-soft px-3 py-2 text-sm text-rose">
                {error}
              </p>
            ) : null}

            <button
              type="button"
              disabled={!canStart || !request}
              onClick={() => request && onStart(request)}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-4 py-3 text-sm font-medium text-white disabled:bg-[#cfc6b6]"
            >
              {busy ? "Opening the desk" : "Begin simulation"}
              <ArrowRight className="h-4 w-4" />
            </button>
            {!difficulty ? (
              <p className="mt-2 text-center text-xs text-ink-soft">
                Select a difficulty to continue.
              </p>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}

function Mark({ label, tone }: { label: string; tone: string }) {
  return (
    <div className="desk-card flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-ink-soft">
      <span className={`h-2.5 w-2.5 rounded-full ${tone}`} />
      {label}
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
    <label className="grid min-w-0 gap-1 text-xs text-ink-soft">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`w-full min-w-0 rounded-lg border border-[#ddd4c4] bg-[#f7f3ea] px-3 py-2 text-sm text-ink outline-none focus:border-teal ${
          mono ? "font-mono" : ""
        }`}
      />
    </label>
  );
}

function Area({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid min-w-0 gap-1 text-xs text-ink-soft">
      {label}
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        className="w-full min-w-0 rounded-lg border border-[#ddd4c4] bg-[#f7f3ea] px-3 py-2 text-sm text-ink outline-none focus:border-teal"
      />
    </label>
  );
}
