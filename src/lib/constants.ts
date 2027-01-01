import type { Difficulty, WealthTier } from "@/types/game";

export const STORAGE_KEY = "xutureative.session.v2";
export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
export const PRIMARY_MODEL = "z-ai/glm-5.3";
export const FALLBACK_MODEL = "nvidia/nemotron-3.5-lightning";
export const START_DATE = "2027-01-04";
export const MAX_CUSTOM_ORDER = 1200;
export const REQUEST_TIMEOUT_MS = 45_000;

export const WEALTH_TIERS: Record<
  WealthTier,
  { label: string; min: number; max: number; capital: number; blurb: string }
> = {
  regular: {
    label: "Regular",
    min: 250_000,
    max: 2_500_000,
    capital: 850_000,
    blurb: "A working fortune. Enough to start, not enough to ignore cash.",
  },
  rich: {
    label: "Rich",
    min: 5_000_000,
    max: 50_000_000,
    capital: 18_000_000,
    blurb: "Family or founder capital, with staff and a real book.",
  },
  wealthy: {
    label: "Wealthy",
    min: 100_000_000,
    max: 999_000_000,
    capital: 240_000_000,
    blurb: "Institutional scale. Boards, lenders, and public scrutiny.",
  },
  top_class: {
    label: "Top Class",
    min: 1_000_000_000,
    max: 50_000_000_000,
    capital: 4_500_000_000,
    blurb: "Sovereign-adjacent reach. Obstacles stay real.",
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
