import { START_DATE, WEALTH_TIERS } from "@/lib/constants";
import { addDays, clamp, plural } from "@/lib/format";
import {
  applyAchievementUnlocks,
  defaultAchievements,
  ensureFourOptions,
  syncDerived,
} from "@/lib/state";
import type {
  CustomStartInput,
  Difficulty,
  EndReport,
  GameState,
  InitRequest,
  MapNode,
  ShippingRoute,
  TurnAction,
  TurnOption,
  WealthTier,
} from "@/types/game";

const CITIES = [
  { city: "Singapore", country: "Singapore", lat: 1.29, lng: 103.85 },
  { city: "Rotterdam", country: "Netherlands", lat: 51.92, lng: 4.48 },
  { city: "Dubai", country: "United Arab Emirates", lat: 25.2, lng: 55.27 },
  { city: "Santos", country: "Brazil", lat: -23.96, lng: -46.33 },
  { city: "Busan", country: "South Korea", lat: 35.18, lng: 129.08 },
  { city: "Mombasa", country: "Kenya", lat: -4.04, lng: 39.67 },
];

const RANDOM_NAMES = ["Amira Chen", "Jonas Hale", "Leila Okonkwo", "Mateo Varga"];
const RANDOM_HOUSES = ["Northline House", "Harbor & Vale", "Serein Partners", "Red Meridian"];

function hash(input: string): number {
  let value = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    value ^= input.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function pick<T>(items: T[], seed: string): T {
  return items[hash(seed) % items.length];
}

function capitalFor(tier: WealthTier | null, custom?: number): number {
  if (typeof custom === "number" && Number.isFinite(custom) && custom > 0) {
    return custom;
  }
  return WEALTH_TIERS[tier ?? "rich"].capital;
}

function difficultyRisk(difficulty: Difficulty): number {
  if (difficulty === "easy") return 16;
  if (difficulty === "hard") return 34;
  return 24;
}

function optionsFor(turn: number, crisis: boolean): TurnOption[] {
  if (crisis) {
    return [
      {
        id: `t${turn}-stabilize`,
        title: "Stabilize the exposed lane",
        summary:
          "Pay the higher insurance, reroute one sailing, and brief lenders before the week closes.",
        posture: "cautious",
        projectedRisk: "low",
      },
      {
        id: `t${turn}-counsel`,
        title: "Open a regulator channel",
        summary:
          "Ask counsel to request a supervised timetable rather than a public finding.",
        posture: "balanced",
        projectedRisk: "medium",
      },
      {
        id: `t${turn}-partner`,
        title: "Share the cargo with an ally",
        summary:
          "Give up margin to keep the contract alive and protect the relationship.",
        posture: "balanced",
        projectedRisk: "medium",
      },
      {
        id: `t${turn}-press`,
        title: "Hold the published schedule",
        summary:
          "Keep the commercial promise and absorb the operational strain in private.",
        posture: "assertive",
        projectedRisk: "high",
      },
    ];
  }

  const sets: TurnOption[][] = [
    [
      {
        id: `t${turn}-ledger`,
        title: "Tighten the ledger",
        summary: "Reconcile cash, delay a discretionary hire, and keep powder dry.",
        posture: "cautious",
        projectedRisk: "low",
      },
      {
        id: `t${turn}-port`,
        title: "Secure a secondary berth",
        summary: "Negotiate overflow capacity at a neighboring port before peak season.",
        posture: "balanced",
        projectedRisk: "medium",
      },
      {
        id: `t${turn}-board`,
        title: "Host a closed commercial dinner",
        summary: "Put two counterparties in one room and test a quieter alliance.",
        posture: "opportunistic",
        projectedRisk: "medium",
      },
      {
        id: `t${turn}-expand`,
        title: "Bid for a distressed contract",
        summary: "Move on a competitor's delayed tender while their counsel is occupied.",
        posture: "assertive",
        projectedRisk: "high",
      },
    ],
    [
      {
        id: `t${turn}-audit`,
        title: "Audit political exposure",
        summary: "Map which licenses, visas, and local partners actually carry the book.",
        posture: "cautious",
        projectedRisk: "low",
      },
      {
        id: `t${turn}-hedge`,
        title: "Hedge the freight spike",
        summary: "Lock a portion of next quarter's fuel and charter costs.",
        posture: "balanced",
        projectedRisk: "low",
      },
      {
        id: `t${turn}-talent`,
        title: "Place a trusted operator",
        summary: "Send a deputy to the weakest node with authority to settle small claims.",
        posture: "balanced",
        projectedRisk: "medium",
      },
      {
        id: `t${turn}-signal`,
        title: "Publish a selective outlook",
        summary: "Shape the market narrative without disclosing the full position.",
        posture: "opportunistic",
        projectedRisk: "medium",
      },
    ],
  ];
  return sets[turn % sets.length];
}

function baseNodes(home: { city: string; country: string; lat: number; lng: number }): MapNode[] {
  return [
    {
      id: "hq",
      name: home.city,
      country: home.country,
      lat: home.lat,
      lng: home.lng,
      kind: "headquarters",
      influence: 62,
      owned: true,
      note: "Principal seat",
    },
    {
      id: "rotterdam",
      name: "Rotterdam",
      country: "Netherlands",
      lat: 51.92,
      lng: 4.48,
      kind: "port",
      influence: 28,
      owned: false,
      note: "European gateway",
    },
    {
      id: "dubai",
      name: "Dubai",
      country: "United Arab Emirates",
      lat: 25.2,
      lng: 55.27,
      kind: "city",
      influence: 22,
      owned: false,
      note: "Capital and re-export desk",
    },
    {
      id: "santos",
      name: "Santos",
      country: "Brazil",
      lat: -23.96,
      lng: -46.33,
      kind: "port",
      influence: 18,
      owned: false,
    },
    {
      id: "busan",
      name: "Busan",
      country: "South Korea",
      lat: 35.18,
      lng: 129.08,
      kind: "ally",
      influence: 24,
      owned: false,
    },
  ];
}

function baseRoutes(): ShippingRoute[] {
  return [
    {
      id: "lane-eu",
      fromId: "hq",
      toId: "rotterdam",
      label: "Westbound manufactured goods",
      status: "active",
      cargo: "Electronics and machinery",
      monthlyValue: 4_800_000,
    },
    {
      id: "lane-gulf",
      fromId: "hq",
      toId: "dubai",
      label: "Gulf capital corridor",
      status: "active",
      cargo: "Project cargo and bullion paper",
      monthlyValue: 3_100_000,
    },
    {
      id: "lane-latam",
      fromId: "santos",
      toId: "hq",
      label: "South Atlantic agri lane",
      status: "strained",
      cargo: "Soy, coffee, and cold chain",
      monthlyValue: 2_200_000,
    },
  ];
}

function resolveHome(request: InitRequest) {
  if (request.mode === "custom" && request.custom?.homeCity) {
    const match = CITIES.find(
      (city) =>
        city.city.toLowerCase() === request.custom?.homeCity?.toLowerCase(),
    );
    if (match) return match;
    return {
      city: request.custom.homeCity,
      country: request.custom.homeCountry || "Independent",
      lat: 1.29,
      lng: 103.85,
    };
  }
  if (request.mode === "random") {
    return pick(CITIES, `${request.difficulty}-home`);
  }
  return CITIES[0];
}

export function mockInit(request: InitRequest): GameState {
  const home = resolveHome(request);
  const tier =
    request.mode === "modified"
      ? request.wealthTier ?? "regular"
      : request.mode === "custom"
        ? null
        : pick(["regular", "rich", "wealthy", "top_class"] as WealthTier[], request.difficulty);
  const custom = request.custom ?? {};
  const capital = capitalFor(
    tier,
    request.mode === "custom" ? custom.startingCapital : undefined,
  );
  const name =
    custom.name?.trim() ||
    (request.mode === "random" ? pick(RANDOM_NAMES, request.difficulty) : "Alex Renner");
  const empireName =
    custom.empireName?.trim() ||
    (request.mode === "random" ? pick(RANDOM_HOUSES, name) : "Renner House");
  const background =
    custom.background?.trim() ||
    "A private principal assembling trade, capital, and political cover across a crowded map.";
  const risk = difficultyRisk(request.difficulty);
  const nodes = baseNodes(home);
  if (home.city !== "Singapore") {
    nodes[0] = { ...nodes[0], name: home.city, country: home.country, lat: home.lat, lng: home.lng };
  }

  const state: GameState = syncDerived({
    version: 1,
    status: "active",
    turn: 0,
    date: START_DATE,
    player: {
      name,
      empireName,
      homeCity: home.city,
      homeCountry: home.country,
      background,
      startMode: request.mode,
      wealthTier: tier,
      difficulty: request.difficulty,
    },
    stats: {
      netWorth: capital,
      cash: Math.round(capital * 0.18),
      monthlyRevenue: Math.round(capital * 0.012),
      influenceScore: tier === "top_class" ? 48 : tier === "wealthy" ? 34 : 18,
      reputation: 54,
      stability: request.difficulty === "hard" ? 52 : 64,
      risk,
      publicStanding: 50,
    },
    situation: `${empireName} opens in ${home.city} with a live book, two reliable lanes, and one strained South Atlantic contract. Counsel wants a quieter first quarter. A rival desk in the same harbor is testing prices.`,
    latestOutcome:
      "The chair is taken. Staff have assembled the first brief: liquidity is adequate, the Santos lane is late, and a municipal election will touch port labor within the month.",
    executiveSummary: `${name} begins with a ${request.difficulty} mandate. The house can grow, but every lane still depends on insurance, labor, and counterparties who can walk.`,
    options: optionsFor(0, false),
    mapNodes: nodes,
    shippingRoutes: baseRoutes(),
    achievements: defaultAchievements(),
    timeline: [
      {
        turn: 0,
        date: START_DATE,
        headline: "Desk opened",
        action: "Assume the chair",
        outcome: "The first brief is on the table.",
        netWorth: capital,
        risk,
        influenceScore: tier === "top_class" ? 48 : 18,
      },
    ],
    lastAction: null,
    netWorth: capital,
    risk,
    influenceScore: 18,
  });

  return applyAchievementUnlocks(state);
}

function extractModifiers(text: string): string[] {
  return [...text.matchAll(/\(([^)]+)\)/g)].map((match) => match[1].trim()).filter(Boolean);
}

export function mockTurn(state: GameState, action: TurnAction): GameState {
  const option =
    action.type === "option"
      ? state.options.find((item) => item.id === action.optionId)
      : undefined;
  const customText = action.type === "custom" ? action.text.trim() : "";
  const modifiers = customText ? extractModifiers(customText) : [];
  const label =
    action.type === "option"
      ? option?.title ?? "Unlisted option"
      : customText || "Custom order";
  const posture = option?.posture ?? (modifiers.length ? "cautious" : "balanced");
  const projected = option?.projectedRisk ?? "medium";

  let cashDelta = 0;
  let worthDelta = 0;
  let riskDelta = 0;
  let influenceDelta = 0;
  let reputationDelta = 0;
  let stabilityDelta = 0;

  if (posture === "cautious") {
    cashDelta = 180_000;
    worthDelta = 90_000;
    riskDelta = -6;
    stabilityDelta = 3;
  } else if (posture === "assertive") {
    cashDelta = -420_000;
    worthDelta = 760_000;
    riskDelta = 8;
    influenceDelta = 4;
    reputationDelta = 1;
  } else if (posture === "opportunistic") {
    cashDelta = -160_000;
    worthDelta = 410_000;
    riskDelta = 5;
    influenceDelta = 3;
  } else {
    cashDelta = -80_000;
    worthDelta = 240_000;
    riskDelta = 1;
    influenceDelta = 2;
    reputationDelta = 2;
  }

  if (projected === "high") riskDelta += 4;
  if (projected === "low") riskDelta -= 2;
  if (state.player.difficulty === "hard") riskDelta += 3;
  if (state.player.difficulty === "easy") riskDelta -= 2;
  if (modifiers.some((item) => /quiet|discreet|legal|counsel/i.test(item))) {
    riskDelta -= 3;
    reputationDelta += 1;
  }
  if (modifiers.some((item) => /public|loud|headline/i.test(item))) {
    riskDelta += 3;
    reputationDelta -= 1;
  }

  const nextRisk = clamp(state.stats.risk + riskDelta, 0, 100);
  const crisis = nextRisk >= 62;
  const date = addDays(state.date, posture === "cautious" ? 14 : 21);
  const nextTurn = state.turn + 1;
  const nodes = state.mapNodes.map((node) => ({ ...node }));
  const routes = state.shippingRoutes.map((route) => ({ ...route }));

  if (posture === "assertive" && nodes[1]) {
    nodes[1].influence = clamp(nodes[1].influence + 8, 0, 100);
    if (nodes[1].influence >= 40) nodes[1].owned = true;
  }
  if (crisis && routes[2]) {
    routes[2].status = "disrupted";
  } else if (routes[2] && posture === "cautious") {
    routes[2].status = "active";
  }
  if (nextRisk >= 78 && !nodes.some((node) => node.kind === "crisis")) {
    nodes.push({
      id: "crisis-lane",
      name: "Santos labor desk",
      country: "Brazil",
      lat: -23.55,
      lng: -46.63,
      kind: "crisis",
      influence: 12,
      owned: false,
      note: "Port labor action and delayed sailings",
    });
  }

  const modifierNote = modifiers.length
    ? ` The desk treated these modifiers as binding: ${modifiers.join("; ")}.`
    : "";
  const outcome = crisis
    ? `${label} moved the book, but the weaker lane is now the story. Insurers have asked for a revised schedule, and one lender wants a call before Friday. A realistic path remains: stabilize the lane, share cargo, or seek a supervised timetable.${modifierNote}`
    : `${label} landed without drama. Cash and reputation moved in line with the posture of the order, and the next brief is already narrower than the last.${modifierNote}`;

  const stats = {
    ...state.stats,
    cash: Math.max(0, state.stats.cash + cashDelta),
    netWorth: Math.max(0, state.stats.netWorth + worthDelta),
    monthlyRevenue: Math.max(0, state.stats.monthlyRevenue + Math.round(worthDelta * 0.04)),
    influenceScore: clamp(state.stats.influenceScore + influenceDelta, 0, 100),
    reputation: clamp(state.stats.reputation + reputationDelta, 0, 100),
    stability: clamp(state.stats.stability + stabilityDelta, 0, 100),
    risk: nextRisk,
    publicStanding: clamp(state.stats.publicStanding + reputationDelta, 0, 100),
  };

  const status = stats.risk >= 100 ? "dead" : "active";
  const next: GameState = syncDerived({
    ...state,
    status,
    turn: nextTurn,
    date,
    stats,
    situation: crisis
      ? "The house is still solvent, but the strained lane is now a public operational problem. Staff have prepared three workable exits and one expensive hold."
      : "The book is orderly. Counterparties are watching the next move more closely than the last headline.",
    latestOutcome: outcome,
    executiveSummary: `${state.player.empireName} is ${status === "dead" ? "no longer a going concern" : "still in the chair"} after ${plural(nextTurn, "turn")}. Influence sits at ${stats.influenceScore}, risk at ${stats.risk}.`,
    options: ensureFourOptions(optionsFor(nextTurn, crisis)),
    mapNodes: nodes,
    shippingRoutes: routes,
    achievements: state.achievements.map((item) => ({ ...item })),
    timeline: [
      ...state.timeline,
      {
        turn: nextTurn,
        date,
        headline: crisis ? "Lane under strain" : label,
        action: label,
        outcome,
        netWorth: stats.netWorth,
        risk: stats.risk,
        influenceScore: stats.influenceScore,
      },
    ],
    lastAction: label,
    netWorth: stats.netWorth,
    risk: stats.risk,
    influenceScore: stats.influenceScore,
  });

  if (state.stats.risk >= 70) {
    const crisisBadge = next.achievements.find((item) => item.id === "crisis-desk");
    if (crisisBadge && !crisisBadge.unlocked) {
      crisisBadge.unlocked = true;
      crisisBadge.unlockedOnTurn = next.turn;
      crisisBadge.unlockedDate = next.date;
    }
  }

  return applyAchievementUnlocks(next);
}

export function mockEnd(state: GameState, reason: "ended" | "dead"): EndReport {
  const unlocked = state.achievements.filter((item) => item.unlocked).length;
  const owned = state.mapNodes.filter((node) => node.owned).length;
  const wealthScore = clamp(Math.log10(Math.max(state.stats.netWorth, 1)) * 8, 8, 36);
  const influenceScore = state.stats.influenceScore * 0.28;
  const survival = reason === "dead" || state.status === "dead" ? 4 : 16;
  const riskPenalty = state.stats.risk * 0.12;
  const score = clamp(
    Math.round(wealthScore + influenceScore + survival + unlocked * 2 + owned * 2 - riskPenalty),
    0,
    100,
  );

  const posture =
    state.stats.risk < 30
      ? "a patient steward who preferred clean books to loud expansion"
      : state.stats.influenceScore > 40
        ? "an operator who spent influence as deliberately as cash"
        : "a principal still learning which rooms actually move the book";

  return {
    score,
    title: reason === "dead" || state.status === "dead" ? "Desk collapsed" : "Desk closed",
    personalityProfile: `${state.player.name} leaves the record as ${posture}. The house style was ${state.player.difficulty}, and the final risk reading was ${state.stats.risk}.`,
    recap: `${state.player.empireName} ran for ${plural(state.turn, "turn")} from ${state.player.homeCity}. ${state.latestOutcome}`,
    highlights: state.timeline.slice(-4).map((entry) => entry.headline),
    snapshot: {
      turns: state.turn,
      finalDate: state.date,
      netWorth: state.stats.netWorth,
      influenceScore: state.stats.influenceScore,
      risk: state.stats.risk,
      status: reason === "dead" || state.status === "dead" ? "dead" : "ended",
      achievementsUnlocked: unlocked,
      nodesControlled: owned,
      empireName: state.player.empireName,
      principal: state.player.name,
    },
  };
}

export function sanitizeInitRequest(body: unknown): InitRequest {
  const data = (body ?? {}) as InitRequest;
  const mode = data.mode === "custom" || data.mode === "modified" || data.mode === "random"
    ? data.mode
    : "random";
  const difficulty =
    data.difficulty === "easy" || data.difficulty === "moderate" || data.difficulty === "hard"
      ? data.difficulty
      : "moderate";
  const wealthTier =
    data.wealthTier === "regular" ||
    data.wealthTier === "rich" ||
    data.wealthTier === "wealthy" ||
    data.wealthTier === "top_class"
      ? data.wealthTier
      : undefined;
  const custom: Partial<CustomStartInput> | undefined = data.custom
    ? {
        name: String(data.custom.name ?? "").slice(0, 80),
        empireName: String(data.custom.empireName ?? "").slice(0, 80),
        homeCity: String(data.custom.homeCity ?? "").slice(0, 80),
        homeCountry: String(data.custom.homeCountry ?? "").slice(0, 80),
        background: String(data.custom.background ?? "").slice(0, 400),
        startingCapital: Number(data.custom.startingCapital) || 0,
      }
    : undefined;
  return { mode, difficulty, wealthTier, custom };
}
