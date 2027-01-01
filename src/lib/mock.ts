import { START_DATE, WEALTH_TIERS } from "@/lib/constants";
import { addDays, clamp, formatMoney, plural } from "@/lib/format";
import {
  applyAchievementUnlocks,
  attachMeta,
  defaultAchievements,
  defaultMeta,
  ensureFourOptions,
  syncElapsed,
} from "@/lib/state";
import type {
  CustomStartInput,
  EndReport,
  GameState,
  InitRequest,
  LatestReport,
  MapNode,
  RiskLevel,
  ShippingRoute,
  TurnAction,
  TurnOption,
  WealthTier,
} from "@/types/game";

const PLACES = [
  { city: "Singapore", country: "Singapore", lat: 1.29, lng: 103.85 },
  { city: "Rotterdam", country: "Netherlands", lat: 51.92, lng: 4.48 },
  { city: "Dubai", country: "United Arab Emirates", lat: 25.2, lng: 55.27 },
  { city: "Santos", country: "Brazil", lat: -23.96, lng: -46.33 },
  { city: "Busan", country: "South Korea", lat: 35.18, lng: 129.08 },
];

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

function riskFromScore(score: number): RiskLevel {
  if (score >= 80) return "Critical";
  if (score >= 60) return "High";
  if (score >= 35) return "Moderate";
  return "Low";
}

function optionsFor(turn: number, crisis: boolean): TurnOption[] {
  if (crisis) {
    return [
      {
        id: `t${turn}-stabilize`,
        title: "Stabilize the exposed lane",
        description: "Pay the higher insurance, reroute one sailing, and brief lenders before the week closes.",
        riskTag: "Low",
      },
      {
        id: `t${turn}-counsel`,
        title: "Open a regulator channel",
        description: "Ask counsel to request a supervised timetable rather than a public finding.",
        riskTag: "Medium",
      },
      {
        id: `t${turn}-partner`,
        title: "Share the cargo with an ally",
        description: "Give up margin to keep the contract alive and protect the relationship.",
        riskTag: "Medium",
      },
      {
        id: `t${turn}-press`,
        title: "Hold the published schedule",
        description: "Keep the commercial promise and absorb the operational strain in private.",
        riskTag: "High",
      },
    ];
  }
  return [
    {
      id: `t${turn}-ledger`,
      title: "Tighten the ledger",
      description: "Reconcile cash, delay a discretionary hire, and keep powder dry.",
      riskTag: "Low",
    },
    {
      id: `t${turn}-hub`,
      title: "Secure a secondary hub",
      description: "Negotiate overflow capacity at a neighboring hub before peak season.",
      riskTag: "Medium",
    },
    {
      id: `t${turn}-factory`,
      title: "Advance the factory file",
      description: "Move one production commitment forward without opening a second front.",
      riskTag: "High",
    },
    {
      id: `t${turn}-bid`,
      title: "Bid for a distressed contract",
      description: "Move on a competitor's delayed tender while their counsel is occupied.",
      riskTag: "Extreme",
    },
  ];
}

function nodesFor(home: (typeof PLACES)[number]): MapNode[] {
  return [
    {
      id: "player",
      name: home.city,
      type: "player",
      status: "active",
      lat: home.lat,
      lng: home.lng,
      country: home.country,
      description: "Current location of the principal.",
      value: 0,
    },
    {
      id: "hq",
      name: `${home.city} HQ`,
      type: "hq",
      status: "active",
      lat: home.lat + 2.4,
      lng: home.lng + 2.1,
      country: home.country,
      description: "Registered seat and treasury desk.",
      value: 12_000_000,
    },
    {
      id: "factory-busan",
      name: "Busan works",
      type: "factory",
      status: "building",
      lat: 35.18,
      lng: 129.08,
      country: "South Korea",
      description: "Assembly line still in commissioning.",
      value: 28_000_000,
    },
    {
      id: "hub-rotterdam",
      name: "Rotterdam hub",
      type: "hub",
      status: "active",
      lat: 51.92,
      lng: 4.48,
      country: "Netherlands",
      description: "European gateway for manufactured goods.",
      value: 16_000_000,
    },
    {
      id: "threat-santos",
      name: "Santos labor desk",
      type: "threat",
      status: "embargoed",
      lat: -23.96,
      lng: -46.33,
      country: "Brazil",
      description: "Port labor action and a temporary cargo hold.",
      value: 0,
    },
  ];
}

function routesFor(): ShippingRoute[] {
  return [
    {
      id: "lane-eu",
      fromNodeId: "hub-rotterdam",
      toLat: 25.2,
      toLng: 55.27,
      toCountry: "United Arab Emirates",
      status: "active",
      label: "Gulf re-export lane",
      cargo: "Project cargo",
    },
    {
      id: "lane-asia",
      fromNodeId: "hq",
      toLat: 35.18,
      toLng: 129.08,
      toCountry: "South Korea",
      status: "active",
      label: "Northeast Asia feeder",
      cargo: "Components",
    },
    {
      id: "lane-latam",
      fromNodeId: "hq",
      toLat: -23.96,
      toLng: -46.33,
      toCountry: "Brazil",
      status: "disrupted",
      label: "South Atlantic agri lane",
      cargo: "Soy and cold chain",
    },
  ];
}

function openingReport(name: string, country: string): LatestReport {
  return {
    headline: `${name} takes the chair in ${country}`,
    summary:
      "The first brief is on the table. Liquidity is adequate, one South Atlantic lane is held, and a municipal calendar will touch port labor within the month.",
    sections: [
      {
        title: "Markets",
        body: "Freight quotes are firm. Insurers have not yet repriced the Brazil lane, but they have asked for a revised schedule.",
      },
      {
        title: "Politics",
        body: "A local election will decide who sits across from the port authority. Counsel wants a quieter first quarter.",
      },
      {
        title: "Operations",
        body: "The Busan works is still building. Rotterdam is the only fully active overseas hub.",
      },
    ],
    deltas: [
      { label: "Net worth", value: "unchanged", direction: "flat" },
      { label: "Risk", value: "opening", direction: "flat" },
      { label: "Influence", value: "opening", direction: "flat" },
    ],
  };
}

function resolveHome(request: InitRequest) {
  const country = request.custom?.startingCountry || request.custom?.nationality;
  if (country) {
    const match = PLACES.find(
      (place) => place.country.toLowerCase() === country.toLowerCase(),
    );
    if (match) return match;
  }
  if (request.mode === "random") return pick(PLACES, request.difficulty);
  return PLACES[0];
}

function wealthFor(request: InitRequest): { tier: WealthTier | null; capital: number } {
  if (request.mode === "custom") {
    const wealth = Number(request.custom?.startingWealth) || 2_000_000;
    return { tier: null, capital: Math.max(50_000, wealth) };
  }
  const tier =
    request.mode === "modified"
      ? request.wealthTier ?? "regular"
      : pick(["regular", "rich", "wealthy", "top_class"] as WealthTier[], request.difficulty);
  const range = WEALTH_TIERS[tier];
  const span = range.max - range.min;
  const capital = range.min + (hash(`${request.mode}-${tier}`) % Math.max(span, 1));
  return { tier, capital: request.mode === "modified" ? range.capital : capital };
}

export function mockInit(request: InitRequest): GameState {
  const home = resolveHome(request);
  const { tier, capital } = wealthFor(request);
  const custom = request.custom ?? {};
  const name = custom.name?.trim() || (request.mode === "random" ? pick(["Amira Chen", "Jonas Hale", "Leila Okonkwo"], request.difficulty) : "Alex Renner");
  const companyName = custom.companyName?.trim();
  const industry = custom.industry?.trim();
  const riskScore = request.difficulty === "hard" ? 42 : request.difficulty === "easy" ? 22 : 32;
  const state = syncElapsed({
    status: "playing",
    turn: 0,
    date: START_DATE,
    startDate: START_DATE,
    timeElapsedDays: 0,
    timeElapsed: "0 days",
    difficulty: request.difficulty,
    startMode: request.mode,
    wealthTier: tier,
    name,
    age: custom.age && custom.age >= 18 ? custom.age : 38,
    nationality: custom.nationality?.trim() || home.country,
    startingCountry: custom.startingCountry?.trim() || home.country,
    backgroundStory:
      custom.backgroundStory?.trim() ||
      "A private principal assembling trade, capital, and political cover across a crowded map.",
    personalGoals:
      custom.personalGoals?.trim() ||
      "Keep the book solvent, open one reliable overseas hub, and avoid a public finding.",
    company: companyName || industry
      ? { name: companyName || `${name.split(" ")[0]} Holdings`, industry: industry || "Trade and logistics" }
      : { name: "Renner House", industry: "Trade and logistics" },
    netWorth: capital,
    peakNetWorth: capital,
    cash: Math.round(capital * 0.18),
    risk: riskFromScore(riskScore),
    influenceScore: tier === "top_class" ? 48 : tier === "wealthy" ? 34 : 18,
    reputation: 54,
    stability: request.difficulty === "hard" ? 52 : 64,
    deathReason: null,
    latestReport: openingReport(name, home.country),
    options: optionsFor(0, false),
    mapNodes: nodesFor(home),
    shippingRoutes: routesFor(),
    achievements: defaultAchievements(),
    achievementsSummary: {
      currentEmpireSummary: `${name} opens in ${home.country} with a live book, one building factory, and one embargoed threat node.`,
      majorMilestones: ["Desk opened"],
      keyTurningPoints: ["First brief issued"],
      activeThreats: ["Santos labor desk is embargoed"],
    },
    timeline: [
      {
        turn: 0,
        date: START_DATE,
        actionTaken: "Assume the chair",
        headline: "Desk opened",
        outcome: "The first brief is on the table.",
      },
    ],
    countriesControlled: [home.country],
    countriesImpacted: [home.country, "Netherlands", "South Korea", "Brazil"],
    meta: defaultMeta(),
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
  const actionTaken =
    action.type === "option" ? option?.title ?? "Unlisted option" : customText || "Custom order";
  const riskTag = option?.riskTag ?? (modifiers.length ? "Low" : "Medium");
  const openedAtRisk = state.risk;

  let worthDelta = 180_000;
  let cashDelta = -40_000;
  let riskScore = state.risk === "Low" ? 22 : state.risk === "Moderate" ? 40 : state.risk === "High" ? 64 : 84;
  let influenceDelta = 1;

  if (riskTag === "Low") {
    worthDelta = 90_000;
    cashDelta = 120_000;
    riskScore -= 8;
  } else if (riskTag === "High") {
    worthDelta = 620_000;
    cashDelta = -280_000;
    riskScore += 8;
    influenceDelta = 3;
  } else if (riskTag === "Extreme") {
    worthDelta = 980_000;
    cashDelta = -460_000;
    riskScore += 14;
    influenceDelta = 4;
  } else {
    worthDelta = 260_000;
    cashDelta = -80_000;
    riskScore += 2;
    influenceDelta = 2;
  }
  if (state.difficulty === "hard") riskScore += 4;
  if (state.difficulty === "easy") riskScore -= 3;
  if (modifiers.some((item) => /quiet|discreet|legal|counsel/i.test(item))) riskScore -= 4;

  const nextRisk = riskFromScore(clamp(riskScore, 0, 100));
  const crisis = nextRisk === "High" || nextRisk === "Critical";
  const date = addDays(state.date, riskTag === "Low" ? 14 : 21);
  const nextTurn = state.turn + 1;
  const nodes = state.mapNodes.map((node) => ({ ...node }));
  const routes = state.shippingRoutes.map((route) => ({ ...route }));
  const factory = nodes.find((node) => node.type === "factory");
  if (factory && riskTag !== "Low") factory.status = "active";
  if (crisis) {
    const threat = nodes.find((node) => node.type === "threat");
    if (threat) threat.status = "hostile";
    if (routes[2]) routes[2].status = "cut_off";
  } else if (routes[2] && riskTag === "Low") {
    routes[2].status = "active";
    const threat = nodes.find((node) => node.type === "threat");
    if (threat) threat.status = "embargoed";
  }

  const netWorth = Math.max(0, state.netWorth + worthDelta);
  const cash = Math.max(0, state.cash + cashDelta);
  const modifierNote = modifiers.length
    ? ` The desk treated these modifiers as binding: ${modifiers.join("; ")}.`
    : "";
  const summary = crisis
    ? `${actionTaken} moved the book, but the weaker lane is now the story. A realistic path remains: stabilize the lane, share cargo, or seek a supervised timetable.${modifierNote}`
    : `${actionTaken} landed without drama. Cash and reputation moved with the risk of the order.${modifierNote}`;

  const next = syncElapsed({
    ...state,
    status: nextRisk === "Critical" && netWorth <= 0 ? "dead" : "playing",
    turn: nextTurn,
    date,
    netWorth,
    peakNetWorth: Math.max(state.peakNetWorth, netWorth),
    cash,
    risk: nextRisk,
    influenceScore: clamp(state.influenceScore + influenceDelta, 0, 100),
    reputation: clamp(state.reputation + (riskTag === "Low" ? 1 : 0), 0, 100),
    stability: clamp(state.stability + (crisis ? -3 : 1), 0, 100),
    deathReason:
      nextRisk === "Critical" && netWorth <= 0
        ? "The book is insolvent and no remaining path can clear the obligations."
        : null,
    latestReport: {
      headline: crisis ? "Lane under strain" : actionTaken,
      summary,
      sections: [
        {
          title: "What changed",
          body: summary,
        },
        {
          title: "Operations",
          body: crisis
            ? "The South Atlantic lane is cut off. Rotterdam remains the working hub."
            : "The book is orderly. Counterparties are watching the next move more closely than the last headline.",
        },
        {
          title: "Watch list",
          body: crisis
            ? "Insurers want a revised schedule. One lender wants a call before Friday."
            : "The Santos desk is still the live political file.",
        },
      ],
      deltas: [
        {
          label: "Net worth",
          value: `${worthDelta >= 0 ? "+" : ""}${formatMoney(worthDelta)}`,
          direction: worthDelta > 0 ? "up" : worthDelta < 0 ? "down" : "flat",
        },
        {
          label: "Cash",
          value: `${cashDelta >= 0 ? "+" : ""}${formatMoney(cashDelta)}`,
          direction: cashDelta > 0 ? "up" : cashDelta < 0 ? "down" : "flat",
        },
        {
          label: "Risk",
          value: nextRisk,
          direction: nextRisk === state.risk ? "flat" : crisis ? "up" : "down",
        },
        {
          label: "Influence",
          value: `${influenceDelta >= 0 ? "+" : ""}${influenceDelta}`,
          direction: influenceDelta > 0 ? "up" : "flat",
        },
      ],
    },
    options: ensureFourOptions(optionsFor(nextTurn, crisis)),
    mapNodes: nodes,
    shippingRoutes: routes,
    achievements: state.achievements.map((item) => ({ ...item })),
    achievementsSummary: {
      currentEmpireSummary: `${state.company?.name ?? state.name} is still in the chair after ${plural(nextTurn, "turn")}. Risk is ${nextRisk}.`,
      majorMilestones: [
        ...state.achievementsSummary.majorMilestones,
        factory?.status === "active" ? "Busan works commissioned" : "Book held through another cycle",
      ].slice(-6),
      keyTurningPoints: [...state.achievementsSummary.keyTurningPoints, actionTaken].slice(-6),
      activeThreats: crisis
        ? ["Santos lane cut off", "Lender call outstanding"]
        : ["Santos labor desk remains embargoed"],
    },
    timeline: [
      ...state.timeline,
      {
        turn: nextTurn,
        date,
        actionTaken,
        headline: crisis ? "Lane under strain" : actionTaken,
        outcome: summary,
      },
    ],
    countriesImpacted: Array.from(new Set([...state.countriesImpacted, "Brazil", "Netherlands"])),
    meta: state.meta,
  });

  return applyAchievementUnlocks(next, openedAtRisk);
}

export function mockEnd(state: GameState, reason: "ended" | "dead"): EndReport {
  const unlocked = state.achievements.filter((item) => item.unlocked).length;
  const wealthScore = clamp(Math.log10(Math.max(state.peakNetWorth, 1)) * 8, 8, 36);
  const survival = reason === "dead" || state.status === "dead" ? 4 : 16;
  const score = clamp(
    Math.round(wealthScore + state.influenceScore * 0.28 + survival + unlocked * 2),
    0,
    100,
  );
  const status = reason === "dead" || state.status === "dead" ? "dead" : "ended";
  return {
    score,
    title: status === "dead" ? "Desk collapsed" : "Desk closed",
    personalityProfile: `${state.name} leaves the record as a principal who treated cash, counsel, and counterparties as the real constraints.`,
    playstyleProfile:
      state.risk === "Low"
        ? "A patient steward who preferred clean books to loud expansion."
        : "An operator willing to spend risk for a larger book.",
    summaryOfActions: state.timeline
      .map((entry) => entry.actionTaken)
      .filter(Boolean)
      .join("; "),
    snapshot: {
      name: state.name,
      age: state.age,
      nationality: state.nationality,
      company: state.company?.name ?? "Private desk",
      finalDate: state.date,
      timeElapsed: state.timeElapsed,
      turns: state.turn,
      netWorth: state.netWorth,
      peakNetWorth: state.peakNetWorth,
      cash: state.cash,
      risk: state.risk,
      influenceScore: state.influenceScore,
      status,
      deathReason: state.deathReason,
      countriesControlled: state.countriesControlled,
      countriesImpacted: state.countriesImpacted,
      achievementsUnlocked: unlocked,
      nodesActive: state.mapNodes.filter((node) => node.status === "active").length,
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
        age: Number(data.custom.age) || 38,
        nationality: String(data.custom.nationality ?? "").slice(0, 80),
        startingCountry: String(data.custom.startingCountry ?? "").slice(0, 80),
        backgroundStory: String(data.custom.backgroundStory ?? "").slice(0, 600),
        startingWealth: Number(data.custom.startingWealth) || 0,
        companyName: String(data.custom.companyName ?? "").slice(0, 80),
        industry: String(data.custom.industry ?? "").slice(0, 80),
        personalGoals: String(data.custom.personalGoals ?? "").slice(0, 400),
      }
    : undefined;
  return { mode, difficulty, wealthTier, custom };
}

export function withMeta(state: GameState, mock: boolean, modelUsed: string | null, fallbackTriggered: boolean): GameState {
  return attachMeta(state, { mock, modelUsed, fallbackTriggered });
}
