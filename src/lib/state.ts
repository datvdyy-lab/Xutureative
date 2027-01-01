import { START_DATE } from "@/lib/constants";
import { clamp } from "@/lib/format";
import {
  asArray,
  asBoolean,
  asNumber,
  asRecord,
  asString,
} from "@/lib/json";
import type {
  Achievement,
  Difficulty,
  EndReport,
  GameState,
  GameStats,
  LifeStatus,
  MapNode,
  NodeKind,
  OptionPosture,
  PlayerProfile,
  RiskLevel,
  RouteStatus,
  ShippingRoute,
  StartMode,
  TimelineEntry,
  TurnOption,
  WealthTier,
} from "@/types/game";

const NODE_KINDS: NodeKind[] = [
  "headquarters",
  "city",
  "port",
  "asset",
  "ally",
  "rival",
  "crisis",
];
const ROUTE_STATUSES: RouteStatus[] = ["active", "strained", "disrupted"];
const POSTURES: OptionPosture[] = [
  "cautious",
  "balanced",
  "assertive",
  "opportunistic",
];
const RISKS: RiskLevel[] = ["low", "medium", "high"];
const STATUSES: LifeStatus[] = ["active", "dead", "ended"];
const MODES: StartMode[] = ["custom", "modified", "random"];
const TIERS: WealthTier[] = ["regular", "rich", "wealthy", "top_class"];
const DIFFS: Difficulty[] = ["easy", "moderate", "hard"];

function pick<T extends string>(value: unknown, allowed: T[], fallback: T): T {
  return typeof value === "string" && allowed.includes(value as T)
    ? (value as T)
    : fallback;
}

export function syncDerived(state: GameState): GameState {
  return {
    ...state,
    netWorth: state.stats.netWorth,
    risk: state.stats.risk,
    influenceScore: state.stats.influenceScore,
  };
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
      description: "Finish a turn with risk at or below 25.",
      unlocked: false,
    },
    {
      id: "continental",
      title: "Continental",
      description: "Hold influence in four or more nodes.",
      unlocked: false,
    },
    {
      id: "crisis-desk",
      title: "Crisis Desk",
      description: "Survive a turn that opened above 70 risk.",
      unlocked: false,
    },
    {
      id: "nine-figures",
      title: "Nine Figures",
      description: "Carry net worth of at least $100 million.",
      unlocked: false,
    },
    {
      id: "decade-watch",
      title: "Long Watch",
      description: "Complete eight turns without ending the desk.",
      unlocked: false,
    },
  ];
}

function normalizeStats(raw: unknown, fallback?: GameStats): GameStats {
  const data = asRecord(raw);
  const base = fallback ?? {
    netWorth: 0,
    cash: 0,
    monthlyRevenue: 0,
    influenceScore: 10,
    reputation: 50,
    stability: 60,
    risk: 20,
    publicStanding: 50,
  };
  return {
    netWorth: asNumber(data.netWorth, base.netWorth),
    cash: asNumber(data.cash, base.cash),
    monthlyRevenue: asNumber(data.monthlyRevenue, base.monthlyRevenue),
    influenceScore: clamp(asNumber(data.influenceScore, base.influenceScore), 0, 100),
    reputation: clamp(asNumber(data.reputation, base.reputation), 0, 100),
    stability: clamp(asNumber(data.stability, base.stability), 0, 100),
    risk: clamp(asNumber(data.risk, base.risk), 0, 100),
    publicStanding: clamp(asNumber(data.publicStanding, base.publicStanding), 0, 100),
  };
}

function normalizePlayer(raw: unknown, fallback?: PlayerProfile): PlayerProfile {
  const data = asRecord(raw);
  const base = fallback ?? {
    name: "Principal",
    empireName: "Unnamed House",
    homeCity: "Singapore",
    homeCountry: "Singapore",
    background: "A private operator entering a crowded board.",
    startMode: "random" as const,
    wealthTier: "rich" as const,
    difficulty: "moderate" as const,
  };
  const wealth = data.wealthTier;
  return {
    name: asString(data.name, base.name).slice(0, 80) || base.name,
    empireName: asString(data.empireName, base.empireName).slice(0, 80) || base.empireName,
    homeCity: asString(data.homeCity, base.homeCity).slice(0, 80) || base.homeCity,
    homeCountry:
      asString(data.homeCountry, base.homeCountry).slice(0, 80) || base.homeCountry,
    background:
      asString(data.background, base.background).slice(0, 400) || base.background,
    startMode: pick(data.startMode, MODES, base.startMode),
    wealthTier:
      wealth === null
        ? null
        : pick(wealth, TIERS, base.wealthTier ?? "rich"),
    difficulty: pick(data.difficulty, DIFFS, base.difficulty),
  };
}

function normalizeNode(raw: unknown, index: number): MapNode | null {
  const data = asRecord(raw);
  const lat = asNumber(data.lat, Number.NaN);
  const lng = asNumber(data.lng, Number.NaN);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    id: asString(data.id, `node-${index}`),
    name: asString(data.name, `Node ${index + 1}`),
    country: asString(data.country, "Unknown"),
    lat: clamp(lat, -85, 85),
    lng: clamp(lng, -180, 180),
    kind: pick(data.kind, NODE_KINDS, "city"),
    influence: clamp(asNumber(data.influence, 10), 0, 100),
    owned: asBoolean(data.owned, false),
    note: asString(data.note) || undefined,
  };
}

function normalizeRoute(raw: unknown, index: number): ShippingRoute | null {
  const data = asRecord(raw);
  const fromId = asString(data.fromId);
  const toId = asString(data.toId);
  if (!fromId || !toId) return null;
  return {
    id: asString(data.id, `route-${index}`),
    fromId,
    toId,
    label: asString(data.label, "Trade lane"),
    status: pick(data.status, ROUTE_STATUSES, "active"),
    cargo: asString(data.cargo, "Mixed cargo"),
    monthlyValue: Math.max(0, asNumber(data.monthlyValue, 0)),
  };
}

function normalizeOption(raw: unknown, index: number): TurnOption {
  const data = asRecord(raw);
  return {
    id: asString(data.id, `opt-${index + 1}`),
    title: asString(data.title, `Option ${index + 1}`),
    summary: asString(data.summary, "A measured course of action."),
    posture: pick(data.posture, POSTURES, "balanced"),
    projectedRisk: pick(data.projectedRisk, RISKS, "medium"),
  };
}

function normalizeAchievement(raw: unknown, index: number): Achievement {
  const data = asRecord(raw);
  return {
    id: asString(data.id, `ach-${index}`),
    title: asString(data.title, "Untitled badge"),
    description: asString(data.description, ""),
    unlocked: asBoolean(data.unlocked, false),
    unlockedOnTurn:
      data.unlockedOnTurn === undefined
        ? undefined
        : asNumber(data.unlockedOnTurn, 0),
    unlockedDate: asString(data.unlockedDate) || undefined,
  };
}

function normalizeTimeline(raw: unknown, index: number): TimelineEntry {
  const data = asRecord(raw);
  return {
    turn: asNumber(data.turn, index),
    date: asString(data.date, START_DATE),
    headline: asString(data.headline, "Desk note"),
    action: asString(data.action, ""),
    outcome: asString(data.outcome, ""),
    netWorth: asNumber(data.netWorth, 0),
    risk: asNumber(data.risk, 0),
    influenceScore: asNumber(data.influenceScore, 0),
  };
}

export function ensureFourOptions(options: TurnOption[]): TurnOption[] {
  const next = options.slice(0, 4);
  const fillers: TurnOption[] = [
    {
      id: "opt-hold",
      title: "Hold the book",
      summary: "Keep current positions, review counterparties, and wait for cleaner information.",
      posture: "cautious",
      projectedRisk: "low",
    },
    {
      id: "opt-audit",
      title: "Commission a quiet audit",
      summary: "Ask counsel and finance to test liquidity, covenants, and political exposure.",
      posture: "cautious",
      projectedRisk: "low",
    },
    {
      id: "opt-ally",
      title: "Call a trusted counterpart",
      summary: "Use an existing relationship to test whether a joint position is available.",
      posture: "balanced",
      projectedRisk: "medium",
    },
    {
      id: "opt-expand",
      title: "Advance one live file",
      summary: "Move a single commercial opportunity forward without opening a second front.",
      posture: "assertive",
      projectedRisk: "medium",
    },
  ];
  while (next.length < 4) {
    next.push(fillers[next.length]);
  }
  return next;
}

export function normalizeGameState(
  raw: unknown,
  fallback?: GameState,
): GameState {
  const data = asRecord(raw);
  const stats = normalizeStats(data.stats ?? data, fallback?.stats);
  const player = normalizePlayer(data.player ?? data, fallback?.player);
  const nodes = asArray(data.mapNodes)
    .map(normalizeNode)
    .filter((node): node is MapNode => Boolean(node));
  const routes = asArray(data.shippingRoutes)
    .map(normalizeRoute)
    .filter((route): route is ShippingRoute => Boolean(route));
  const options = ensureFourOptions(
    asArray(data.options).map((item, index) => normalizeOption(item, index)),
  );
  const achievements = asArray(data.achievements).map(normalizeAchievement);
  const timeline = asArray(data.timeline).map(normalizeTimeline);

  const state: GameState = {
    version: 1,
    status: pick(data.status, STATUSES, fallback?.status ?? "active"),
    turn: Math.max(0, Math.round(asNumber(data.turn, fallback?.turn ?? 0))),
    date: asString(data.date, fallback?.date ?? START_DATE),
    player,
    stats,
    situation: asString(data.situation, fallback?.situation ?? ""),
    latestOutcome: asString(data.latestOutcome, fallback?.latestOutcome ?? ""),
    executiveSummary: asString(
      data.executiveSummary,
      fallback?.executiveSummary ?? "",
    ),
    options,
    mapNodes: nodes.length ? nodes : fallback?.mapNodes ?? [],
    shippingRoutes: routes.length ? routes : fallback?.shippingRoutes ?? [],
    achievements: achievements.length
      ? achievements
      : fallback?.achievements ?? defaultAchievements(),
    timeline: timeline.length ? timeline : fallback?.timeline ?? [],
    lastAction:
      data.lastAction === null
        ? null
        : asString(data.lastAction, fallback?.lastAction ?? "") || null,
    netWorth: stats.netWorth,
    risk: stats.risk,
    influenceScore: stats.influenceScore,
  };

  if (state.stats.risk >= 100 && state.status === "active") {
    state.status = "dead";
  }
  return syncDerived(state);
}

export function normalizeEndReport(raw: unknown, state: GameState): EndReport {
  const data = asRecord(raw);
  const snapshot = asRecord(data.snapshot);
  const highlights = asArray(data.highlights)
    .map((item) => asString(item))
    .filter(Boolean)
    .slice(0, 6);
  return {
    score: clamp(Math.round(asNumber(data.score, 50)), 0, 100),
    title: asString(data.title, "Closed desk"),
    personalityProfile: asString(
      data.personalityProfile,
      "A principal whose record is still being written.",
    ),
    recap: asString(data.recap, state.executiveSummary || state.latestOutcome),
    highlights: highlights.length
      ? highlights
      : state.timeline.slice(-3).map((entry) => entry.headline),
    snapshot: {
      turns: asNumber(snapshot.turns, state.turn),
      finalDate: asString(snapshot.finalDate, state.date),
      netWorth: asNumber(snapshot.netWorth, state.stats.netWorth),
      influenceScore: asNumber(snapshot.influenceScore, state.stats.influenceScore),
      risk: asNumber(snapshot.risk, state.stats.risk),
      status: pick(snapshot.status, STATUSES, state.status),
      achievementsUnlocked: asNumber(
        snapshot.achievementsUnlocked,
        state.achievements.filter((item) => item.unlocked).length,
      ),
      nodesControlled: asNumber(
        snapshot.nodesControlled,
        state.mapNodes.filter((node) => node.owned).length,
      ),
      empireName: asString(snapshot.empireName, state.player.empireName),
      principal: asString(snapshot.principal, state.player.name),
    },
  };
}

export function applyAchievementUnlocks(state: GameState): GameState {
  const owned = state.mapNodes.filter((node) => node.owned || node.influence >= 40).length;
  const activeRoutes = state.shippingRoutes.filter((route) => route.status === "active").length;
  const unlock = (id: string) => {
    const item = state.achievements.find((achievement) => achievement.id === id);
    if (item && !item.unlocked) {
      item.unlocked = true;
      item.unlockedOnTurn = state.turn;
      item.unlockedDate = state.date;
    }
  };

  if (state.turn >= 1) unlock("first-order");
  if (activeRoutes >= 3) unlock("shipping-book");
  if (state.turn >= 1 && state.stats.risk <= 25) unlock("quiet-hands");
  if (owned >= 4) unlock("continental");
  if (state.stats.netWorth >= 100_000_000) unlock("nine-figures");
  if (state.turn >= 8 && state.status === "active") unlock("decade-watch");

  return state;
}
