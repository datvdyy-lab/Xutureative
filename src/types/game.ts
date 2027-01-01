export type Difficulty = "easy" | "moderate" | "hard";
export type StartMode = "custom" | "modified" | "random";
export type WealthTier = "regular" | "rich" | "wealthy" | "top_class";
export type LifeStatus = "active" | "dead" | "ended";
export type NodeKind =
  | "headquarters"
  | "city"
  | "port"
  | "asset"
  | "ally"
  | "rival"
  | "crisis";
export type RouteStatus = "active" | "strained" | "disrupted";
export type OptionPosture = "cautious" | "balanced" | "assertive" | "opportunistic";
export type RiskLevel = "low" | "medium" | "high";

export interface MapNode {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  kind: NodeKind;
  influence: number;
  owned: boolean;
  note?: string;
}

export interface ShippingRoute {
  id: string;
  fromId: string;
  toId: string;
  label: string;
  status: RouteStatus;
  cargo: string;
  monthlyValue: number;
}

export interface TurnOption {
  id: string;
  title: string;
  summary: string;
  posture: OptionPosture;
  projectedRisk: RiskLevel;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedOnTurn?: number;
  unlockedDate?: string;
}

export interface TimelineEntry {
  turn: number;
  date: string;
  headline: string;
  action: string;
  outcome: string;
  netWorth: number;
  risk: number;
  influenceScore: number;
}

export interface PlayerProfile {
  name: string;
  empireName: string;
  homeCity: string;
  homeCountry: string;
  background: string;
  startMode: StartMode;
  wealthTier: WealthTier | null;
  difficulty: Difficulty;
}

export interface GameStats {
  netWorth: number;
  cash: number;
  monthlyRevenue: number;
  influenceScore: number;
  reputation: number;
  stability: number;
  risk: number;
  publicStanding: number;
}

export interface GameState {
  version: 1;
  status: LifeStatus;
  turn: number;
  date: string;
  player: PlayerProfile;
  stats: GameStats;
  situation: string;
  latestOutcome: string;
  executiveSummary: string;
  options: TurnOption[];
  mapNodes: MapNode[];
  shippingRoutes: ShippingRoute[];
  achievements: Achievement[];
  timeline: TimelineEntry[];
  lastAction: string | null;
  netWorth: number;
  risk: number;
  influenceScore: number;
}

export interface CustomStartInput {
  name: string;
  empireName: string;
  homeCity: string;
  homeCountry: string;
  background: string;
  startingCapital: number;
}

export interface InitRequest {
  mode: StartMode;
  difficulty: Difficulty;
  wealthTier?: WealthTier;
  custom?: Partial<CustomStartInput>;
}

export type TurnAction =
  | { type: "option"; optionId: string }
  | { type: "custom"; text: string };

export interface TurnRequest {
  state: GameState;
  action: TurnAction;
}

export interface EndRequest {
  state: GameState;
  reason: "ended" | "dead";
}

export interface ApiMeta {
  model: string | null;
  usedFallback: boolean;
  mock: boolean;
  primaryModel: string;
  fallbackModel: string;
}

export interface EndSnapshot {
  turns: number;
  finalDate: string;
  netWorth: number;
  influenceScore: number;
  risk: number;
  status: LifeStatus;
  achievementsUnlocked: number;
  nodesControlled: number;
  empireName: string;
  principal: string;
}

export interface EndReport {
  score: number;
  title: string;
  personalityProfile: string;
  recap: string;
  highlights: string[];
  snapshot: EndSnapshot;
}

export interface InitResponse {
  state: GameState;
  meta: ApiMeta;
}

export interface TurnResponse {
  state: GameState;
  meta: ApiMeta;
}

export interface EndResponse {
  report: EndReport;
  state: GameState;
  meta: ApiMeta;
}

export interface SessionRecord {
  state: GameState;
  report: EndReport | null;
  meta: ApiMeta | null;
}
