import { START_DATE } from "@/lib/constants";
import { clamp, daysBetween, formatElapsed } from "@/lib/format";
import {
  asArray,
  asBoolean,
  asNumber,
  asRecord,
  asString,
} from "@/lib/json";
import type {
  Achievement,
  AchievementsSummary,
  Company,
  Difficulty,
  EndReport,
  GameMeta,
  GameState,
  GameStatus,
  LatestReport,
  MapNode,
  NodeStatus,
  NodeType,
  OptionRiskTag,
  ReportDelta,
  RiskLevel,
  RouteStatus,
  ShippingRoute,
  StartMode,
  TimelineEntry,
  TurnOption,
  WealthTier,
} from "@/types/game";

const STATUSES: GameStatus[] = ["playing", "dead", "ended"];
const RISKS: RiskLevel[] = ["Low", "Moderate", "High", "Critical"];
const NODE_TYPES: NodeType[] = ["player", "hq", "factory", "hub", "threat"];
const NODE_STATUSES: NodeStatus[] = [
  "active",
  "frozen",
  "embargoed",
  "building",
  "hostile",
];
const ROUTE_STATUSES: RouteStatus[] = ["active", "cut_off", "disrupted"];
const OPTION_RISKS: OptionRiskTag[] = ["Low", "Medium", "High", "Extreme"];
const MODES: StartMode[] = ["custom", "modified", "random"];
const TIERS: WealthTier[] = ["regular", "rich", "wealthy", "top_class"];
const DIFFS: Difficulty[] = ["easy", "moderate", "hard"];

function pick<T extends string>(value: unknown, allowed: T[], fallback: T): T {
  return typeof value === "string" && allowed.includes(value as T)
    ? (value as T)
    : fallback;
}

export function defaultMeta(): GameMeta {
  return { modelUsed: null, fallbackTriggered: false, mock: true };
}

export function defaultAchievements(): Achievement[] {
  return [
    {
      id: "first-desk",
      title: "First Desk",
      description: "Open a simulation and take the chair.",
      unlocked: true,
      unlockedOnTurn: 0,
      unlockedDate: START_DATE,
    },
    {
      id: "first-order",
      title: "First Order",
      description: "Issue the first executive action.",
      unlocked: false,
    },
    {
      id: "shipping-book",
      title: "Shipping Book",
      description: "Keep three or more active trade lanes.",
      unlocked: false,
    },
    {
      id: "quiet-hands",
      title: "Quiet Hands",
      description: "Finish a turn with risk at Low.",
      unlocked: false,
    },
    {
      id: "continental",
      title: "Continental",
      description: "Control or impact four or more countries.",
      unlocked: false,
    },
    {
      id: "crisis-desk",
      title: "Crisis Desk",
      description: "Survive a turn that opened at High or Critical risk.",
      unlocked: false,
    },
    {
      id: "nine-figures",
      title: "Nine Figures",
      description: "Carry net worth of at least $100 million.",
      unlocked: false,
    },
    {
      id: "long-watch",
      title: "Long Watch",
      description: "Complete eight turns without ending the desk.",
      unlocked: false,
    },
  ];
}

export function emptySummary(): AchievementsSummary {
  return {
    currentEmpireSummary: "",
    majorMilestones: [],
    keyTurningPoints: [],
    activeThreats: [],
  };
}

export function ensureFourOptions(options: TurnOption[]): TurnOption[] {
  const next = options.slice(0, 4);
  const fillers: TurnOption[] = [
    {
      id: "opt-hold",
      title: "Hold the book",
      description: "Keep current positions, review counterparties, and wait for cleaner information.",
      riskTag: "Low",
    },
    {
      id: "opt-audit",
      title: "Commission a quiet audit",
      description: "Ask counsel and finance to test liquidity, covenants, and political exposure.",
      riskTag: "Low",
    },
    {
      id: "opt-ally",
      title: "Call a trusted counterpart",
      description: "Use an existing relationship to test whether a joint position is available.",
      riskTag: "Medium",
    },
    {
      id: "opt-expand",
      title: "Advance one live file",
      description: "Move a single commercial opportunity forward without opening a second front.",
      riskTag: "Medium",
    },
  ];
  while (next.length < 4) next.push(fillers[next.length]);
  return next;
}

function normalizeNode(raw: unknown, index: number): MapNode | null {
  const data = asRecord(raw);
  const lat = asNumber(data.lat, Number.NaN);
  const lng = asNumber(data.lng, Number.NaN);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    id: asString(data.id, `node-${index}`),
    name: asString(data.name, `Node ${index + 1}`),
    type: pick(data.type, NODE_TYPES, "hub"),
    status: pick(data.status, NODE_STATUSES, "active"),
    lat: clamp(lat, -85, 85),
    lng: clamp(lng, -180, 180),
    country: asString(data.country, "Unknown"),
    description: asString(data.description, ""),
    value: asNumber(data.value, 0),
  };
}

function normalizeRoute(raw: unknown, index: number): ShippingRoute | null {
  const data = asRecord(raw);
  const fromNodeId = asString(data.fromNodeId);
  const toLat = asNumber(data.toLat, Number.NaN);
  const toLng = asNumber(data.toLng, Number.NaN);
  if (!fromNodeId || !Number.isFinite(toLat) || !Number.isFinite(toLng)) return null;
  return {
    id: asString(data.id, `route-${index}`),
    fromNodeId,
    toLat: clamp(toLat, -85, 85),
    toLng: clamp(toLng, -180, 180),
    toCountry: asString(data.toCountry, "Unknown"),
    status: pick(data.status, ROUTE_STATUSES, "active"),
    label: asString(data.label, "Trade lane"),
    cargo: asString(data.cargo, "Mixed cargo"),
  };
}

function normalizeOption(raw: unknown, index: number): TurnOption {
  const data = asRecord(raw);
  return {
    id: asString(data.id, `opt-${index + 1}`),
    title: asString(data.title, `Option ${index + 1}`),
    description: asString(data.description, asString(data.summary, "A measured course of action.")),
    riskTag: pick(data.riskTag, OPTION_RISKS, "Medium"),
  };
}

function normalizeReport(raw: unknown, fallback?: LatestReport): LatestReport {
  const data = asRecord(raw);
  const sections = asArray(data.sections).map((item) => {
    const section = asRecord(item);
    return {
      title: asString(section.title, "Note"),
      body: asString(section.body, asString(section.text, "")),
    };
  }).filter((section) => section.body);
  const deltas = asArray(data.deltas).map((item) => {
    const delta = asRecord(item);
    const direction = delta.direction === "up" || delta.direction === "down" || delta.direction === "flat"
      ? delta.direction
      : "flat";
    return {
      label: asString(delta.label, "Change"),
      value: asString(delta.value, String(delta.value ?? "")),
      direction,
    } satisfies ReportDelta;
  });
  return {
    headline: asString(data.headline, fallback?.headline ?? "Desk opens"),
    summary: asString(data.summary, fallback?.summary ?? ""),
    sections: sections.length ? sections : fallback?.sections ?? [],
    deltas: deltas.length ? deltas : fallback?.deltas ?? [],
  };
}

function normalizeSummary(raw: unknown, fallback?: AchievementsSummary): AchievementsSummary {
  const data = asRecord(raw);
  const list = (value: unknown, prior: string[]) => {
    const items = asArray(value).map((item) => asString(item)).filter(Boolean);
    return items.length ? items : prior;
  };
  return {
    currentEmpireSummary: asString(
      data.currentEmpireSummary,
      fallback?.currentEmpireSummary ?? "",
    ),
    majorMilestones: list(data.majorMilestones, fallback?.majorMilestones ?? []),
    keyTurningPoints: list(data.keyTurningPoints, fallback?.keyTurningPoints ?? []),
    activeThreats: list(data.activeThreats, fallback?.activeThreats ?? []),
  };
}

function normalizeCompany(raw: unknown, fallback: Company | null): Company | null {
  if (raw === null) return null;
  const data = asRecord(raw);
  const name = asString(data.name, fallback?.name ?? "");
  const industry = asString(data.industry, fallback?.industry ?? "");
  if (!name && !industry) return fallback;
  return { name: name || "Unnamed company", industry: industry || "Diversified" };
}

function normalizeMeta(raw: unknown, fallback?: GameMeta): GameMeta {
  const data = asRecord(raw);
  return {
    modelUsed:
      data.modelUsed === null
        ? null
        : asString(data.modelUsed, fallback?.modelUsed ?? "") || fallback?.modelUsed || null,
    fallbackTriggered: asBoolean(data.fallbackTriggered, fallback?.fallbackTriggered ?? false),
    mock: asBoolean(data.mock, fallback?.mock ?? false),
  };
}

export function syncElapsed(state: GameState): GameState {
  const days = daysBetween(state.startDate, state.date);
  return {
    ...state,
    timeElapsedDays: days,
    timeElapsed: formatElapsed(days),
    peakNetWorth: Math.max(state.peakNetWorth, state.netWorth),
  };
}

export function normalizeGameState(raw: unknown, fallback?: GameState): GameState {
  const data = asRecord(raw);
  const startDate = asString(data.startDate, fallback?.startDate ?? START_DATE);
  const date = asString(data.date, fallback?.date ?? startDate);
  const nodes = asArray(data.mapNodes)
    .map(normalizeNode)
    .filter((node): node is MapNode => Boolean(node));
  const routes = asArray(data.shippingRoutes)
    .map(normalizeRoute)
    .filter((route): route is ShippingRoute => Boolean(route));
  const achievements = asArray(data.achievements).map((item, index) => {
    const achievement = asRecord(item);
    return {
      id: asString(achievement.id, `ach-${index}`),
      title: asString(achievement.title, "Untitled badge"),
      description: asString(achievement.description, ""),
      unlocked: asBoolean(achievement.unlocked, false),
      unlockedOnTurn:
        achievement.unlockedOnTurn === undefined
          ? undefined
          : asNumber(achievement.unlockedOnTurn, 0),
      unlockedDate: asString(achievement.unlockedDate) || undefined,
    } satisfies Achievement;
  });
  const timeline = asArray(data.timeline).map((item, index) => {
    const entry = asRecord(item);
    return {
      turn: asNumber(entry.turn, index),
      date: asString(entry.date, date),
      actionTaken: asString(entry.actionTaken, asString(entry.action, "")),
      headline: asString(entry.headline, "Desk note"),
      outcome: asString(entry.outcome, ""),
    } satisfies TimelineEntry;
  });

  const netWorth = asNumber(data.netWorth, fallback?.netWorth ?? 0);
  const state: GameState = {
    status: pick(data.status, STATUSES, fallback?.status ?? "playing"),
    turn: Math.max(0, Math.round(asNumber(data.turn, fallback?.turn ?? 0))),
    date,
    startDate,
    timeElapsedDays: asNumber(data.timeElapsedDays, fallback?.timeElapsedDays ?? 0),
    timeElapsed: asString(data.timeElapsed, fallback?.timeElapsed ?? "0 days"),
    difficulty: pick(data.difficulty, DIFFS, fallback?.difficulty ?? "moderate"),
    startMode: pick(data.startMode, MODES, fallback?.startMode ?? "random"),
    wealthTier:
      data.wealthTier === null
        ? null
        : pick(data.wealthTier, TIERS, fallback?.wealthTier ?? "rich"),
    name: asString(data.name, fallback?.name ?? "Principal").slice(0, 80),
    age: clamp(Math.round(asNumber(data.age, fallback?.age ?? 38)), 18, 99),
    nationality: asString(data.nationality, fallback?.nationality ?? "Singapore"),
    startingCountry: asString(
      data.startingCountry,
      fallback?.startingCountry ?? "Singapore",
    ),
    backgroundStory: asString(data.backgroundStory, fallback?.backgroundStory ?? ""),
    personalGoals: asString(data.personalGoals, fallback?.personalGoals ?? ""),
    company: normalizeCompany(data.company, fallback?.company ?? null),
    netWorth,
    peakNetWorth: Math.max(
      asNumber(data.peakNetWorth, fallback?.peakNetWorth ?? netWorth),
      netWorth,
    ),
    cash: asNumber(data.cash, fallback?.cash ?? 0),
    risk: pick(data.risk, RISKS, fallback?.risk ?? "Moderate"),
    influenceScore: clamp(
      asNumber(data.influenceScore, fallback?.influenceScore ?? 10),
      0,
      100,
    ),
    reputation: clamp(asNumber(data.reputation, fallback?.reputation ?? 50), 0, 100),
    stability: clamp(asNumber(data.stability, fallback?.stability ?? 60), 0, 100),
    deathReason:
      data.deathReason === null
        ? null
        : asString(data.deathReason, fallback?.deathReason ?? "") || null,
    latestReport: normalizeReport(data.latestReport, fallback?.latestReport),
    options: ensureFourOptions(
      asArray(data.options).map((item, index) => normalizeOption(item, index)),
    ),
    mapNodes: nodes.length ? nodes : fallback?.mapNodes ?? [],
    shippingRoutes: routes.length ? routes : fallback?.shippingRoutes ?? [],
    achievements: achievements.length
      ? achievements
      : fallback?.achievements ?? defaultAchievements(),
    achievementsSummary: normalizeSummary(
      data.achievementsSummary,
      fallback?.achievementsSummary,
    ),
    timeline: timeline.length ? timeline : fallback?.timeline ?? [],
    countriesControlled: asArray(data.countriesControlled)
      .map((item) => asString(item))
      .filter(Boolean),
    countriesImpacted: asArray(data.countriesImpacted)
      .map((item) => asString(item))
      .filter(Boolean),
    meta: normalizeMeta(data.meta, fallback?.meta),
  };

  if (!state.countriesControlled.length) {
    state.countriesControlled = fallback?.countriesControlled ?? [state.startingCountry];
  }
  if (!state.countriesImpacted.length) {
    state.countriesImpacted = fallback?.countriesImpacted ?? [state.startingCountry];
  }
  if (state.risk === "Critical" && state.status === "playing" && state.netWorth <= 0) {
    state.status = "dead";
    state.deathReason = state.deathReason ?? "The book is insolvent and no remaining path can clear the obligations.";
  }
  return syncElapsed(state);
}

export function normalizeEndReport(raw: unknown, state: GameState): EndReport {
  const data = asRecord(raw);
  const snapshot = asRecord(data.snapshot);
  const list = (value: unknown, fallback: string[]) => {
    const items = asArray(value).map((item) => asString(item)).filter(Boolean);
    return items.length ? items : fallback;
  };
  return {
    score: clamp(Math.round(asNumber(data.score, 50)), 0, 100),
    title: asString(data.title, "Closed desk"),
    personalityProfile: asString(
      data.personalityProfile,
      "A principal whose record is still being written.",
    ),
    playstyleProfile: asString(
      data.playstyleProfile,
      "The desk mixed caution with selective expansion.",
    ),
    summaryOfActions: asString(
      data.summaryOfActions,
      state.timeline.map((entry) => entry.actionTaken).filter(Boolean).join(" "),
    ),
    snapshot: {
      name: asString(snapshot.name, state.name),
      age: asNumber(snapshot.age, state.age),
      nationality: asString(snapshot.nationality, state.nationality),
      company: asString(snapshot.company, state.company?.name ?? "Private desk"),
      finalDate: asString(snapshot.finalDate, state.date),
      timeElapsed: asString(snapshot.timeElapsed, state.timeElapsed),
      turns: asNumber(snapshot.turns, state.turn),
      netWorth: asNumber(snapshot.netWorth, state.netWorth),
      peakNetWorth: asNumber(snapshot.peakNetWorth, state.peakNetWorth),
      cash: asNumber(snapshot.cash, state.cash),
      risk: pick(snapshot.risk, RISKS, state.risk),
      influenceScore: asNumber(snapshot.influenceScore, state.influenceScore),
      status: pick(snapshot.status, STATUSES, state.status),
      deathReason:
        snapshot.deathReason === null
          ? null
          : asString(snapshot.deathReason, state.deathReason ?? "") || state.deathReason,
      countriesControlled: list(snapshot.countriesControlled, state.countriesControlled),
      countriesImpacted: list(snapshot.countriesImpacted, state.countriesImpacted),
      achievementsUnlocked: asNumber(
        snapshot.achievementsUnlocked,
        state.achievements.filter((item) => item.unlocked).length,
      ),
      nodesActive: asNumber(
        snapshot.nodesActive,
        state.mapNodes.filter((node) => node.status === "active").length,
      ),
    },
  };
}

export function applyAchievementUnlocks(state: GameState, openedAtRisk?: RiskLevel): GameState {
  const unlock = (id: string) => {
    const item = state.achievements.find((achievement) => achievement.id === id);
    if (item && !item.unlocked) {
      item.unlocked = true;
      item.unlockedOnTurn = state.turn;
      item.unlockedDate = state.date;
    }
  };
  const countries = new Set([...state.countriesControlled, ...state.countriesImpacted]);
  const activeRoutes = state.shippingRoutes.filter((route) => route.status === "active").length;
  if (state.turn >= 1) unlock("first-order");
  if (activeRoutes >= 3) unlock("shipping-book");
  if (state.turn >= 1 && state.risk === "Low") unlock("quiet-hands");
  if (countries.size >= 4) unlock("continental");
  if (state.peakNetWorth >= 100_000_000) unlock("nine-figures");
  if (state.turn >= 8 && state.status === "playing") unlock("long-watch");
  if (openedAtRisk === "High" || openedAtRisk === "Critical") unlock("crisis-desk");
  return state;
}

export function attachMeta(state: GameState, meta: GameMeta): GameState {
  return { ...state, meta };
}
