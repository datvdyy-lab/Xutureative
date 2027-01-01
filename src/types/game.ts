export type Difficulty = "easy" | "moderate" | "hard";
export type StartMode = "custom" | "modified" | "random";
export type WealthTier = "regular" | "rich" | "wealthy" | "top_class";
export type GameStatus = "playing" | "dead" | "ended";
export type RiskLevel = "Low" | "Moderate" | "High" | "Critical";
export type NodeType = "player" | "hq" | "factory" | "hub" | "threat";
export type NodeStatus = "active" | "frozen" | "embargoed" | "building" | "hostile";
export type RouteStatus = "active" | "cut_off" | "disrupted";
export type OptionRiskTag = "Low" | "Medium" | "High" | "Extreme";

export interface MapNode {
  id: string;
  name: string;
  type: NodeType;
  status: NodeStatus;
  lat: number;
  lng: number;
  country: string;
  description: string;
  value: number;
}

export interface ShippingRoute {
  id: string;
  fromNodeId: string;
  toLat: number;
  toLng: number;
  toCountry: string;
  status: RouteStatus;
  label: string;
  cargo: string;
}

export interface TurnOption {
  id: string;
  title: string;
  description: string;
  riskTag: OptionRiskTag;
}

export interface ReportSection {
  title: string;
  body: string;
}

export interface ReportDelta {
  label: string;
  value: string;
  direction: "up" | "down" | "flat";
}

export interface LatestReport {
  headline: string;
  summary: string;
  sections: ReportSection[];
  deltas: ReportDelta[];
}

export interface AchievementsSummary {
  currentEmpireSummary: string;
  majorMilestones: string[];
  keyTurningPoints: string[];
  activeThreats: string[];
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
  actionTaken: string;
  headline: string;
  outcome: string;
}

export interface Company {
  name: string;
  industry: string;
}

export interface GameMeta {
  modelUsed: string | null;
  fallbackTriggered: boolean;
  mock: boolean;
}

export interface GameState {
  status: GameStatus;
  turn: number;
  date: string;
  startDate: string;
  timeElapsedDays: number;
  timeElapsed: string;
  difficulty: Difficulty;
  startMode: StartMode;
  wealthTier: WealthTier | null;
  name: string;
  age: number;
  nationality: string;
  startingCountry: string;
  backgroundStory: string;
  personalGoals: string;
  company: Company | null;
  netWorth: number;
  peakNetWorth: number;
  cash: number;
  risk: RiskLevel;
  influenceScore: number;
  reputation: number;
  stability: number;
  deathReason: string | null;
  latestReport: LatestReport;
  options: TurnOption[];
  mapNodes: MapNode[];
  shippingRoutes: ShippingRoute[];
  achievements: Achievement[];
  achievementsSummary: AchievementsSummary;
  timeline: TimelineEntry[];
  countriesControlled: string[];
  countriesImpacted: string[];
  meta: GameMeta;
}

export interface CustomStartInput {
  name: string;
  age: number;
  nationality: string;
  startingCountry: string;
  backgroundStory: string;
  startingWealth: number;
  companyName: string;
  industry: string;
  personalGoals: string;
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

export interface EndSnapshot {
  name: string;
  age: number;
  nationality: string;
  company: string;
  finalDate: string;
  timeElapsed: string;
  turns: number;
  netWorth: number;
  peakNetWorth: number;
  cash: number;
  risk: RiskLevel;
  influenceScore: number;
  status: GameStatus;
  deathReason: string | null;
  countriesControlled: string[];
  countriesImpacted: string[];
  achievementsUnlocked: number;
  nodesActive: number;
}

export interface EndReport {
  score: number;
  title: string;
  personalityProfile: string;
  playstyleProfile: string;
  summaryOfActions: string;
  snapshot: EndSnapshot;
}

export interface InitResponse {
  state: GameState;
  meta: GameMeta;
}

export interface TurnResponse {
  state: GameState;
  meta: GameMeta;
}

export interface EndResponse {
  report: EndReport;
  state: GameState;
  meta: GameMeta;
}

export interface SessionRecord {
  state: GameState;
  report: EndReport | null;
}
