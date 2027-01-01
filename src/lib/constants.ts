import type { Difficulty, WealthTier } from "@/types/game";

export const STORAGE_KEY = "xutureative.session.v1";
export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
export const PRIMARY_MODEL = "z-ai/glm-5.3";
export const FALLBACK_MODEL = "nvidia/nemotron-3.5-lightning";
export const START_DATE = "2027-01-04";
export const MAX_CUSTOM_ORDER = 1200;
export const REQUEST_TIMEOUT_MS = 45_000;

export const WEALTH_TIERS: Record<
  WealthTier,
  { label: string; capital: number; blurb: string }
> = {
  regular: {
    label: "Regular",
    capital: 2_400_000,
    blurb: "A private office with a real but finite runway.",
  },
  rich: {
    label: "Rich",
    capital: 48_000_000,
    blurb: "Family capital, a small staff, and room to place bets.",
  },
  wealthy: {
    label: "Wealthy",
    capital: 620_000_000,
    blurb: "Institutional scale, with boards, lenders, and public scrutiny.",
  },
  top_class: {
    label: "Top Class",
    capital: 8_400_000_000,
    blurb: "Sovereign-adjacent reach. Obstacles stay real, not theatrical.",
  },
};

export const DIFFICULTIES: Record<
  Difficulty,
  { label: string; blurb: string }
> = {
  easy: {
    label: "Easy",
    blurb: "Clearer signals, slower crises, still bound by real constraints.",
  },
  moderate: {
    label: "Moderate",
    blurb: "Standard friction: regulators, rivals, weather, and politics.",
  },
  hard: {
    label: "Hard",
    blurb: "Tighter margins and faster contagion. Never cartoonishly impossible.",
  },
};
