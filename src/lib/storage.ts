import { STORAGE_KEY } from "@/lib/constants";
import { normalizeEndReport, normalizeGameState } from "@/lib/state";
import type { EndReport, GameState, SessionRecord } from "@/types/game";

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    window.addEventListener("storage", listener);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", listener);
    }
  };
}

export function getSessionSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STORAGE_KEY);
}

export function getServerSessionSnapshot(): string | null {
  return null;
}

export function parseSession(raw: string | null): SessionRecord | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SessionRecord;
    if (!parsed?.state) return null;
    const state = normalizeGameState(parsed.state);
    const report = parsed.report
      ? normalizeEndReport(parsed.report, state)
      : null;
    return { state, report };
  } catch {
    return null;
  }
}

export function saveSession(state: GameState, report: EndReport | null): void {
  if (typeof window === "undefined") return;
  const record: SessionRecord = { state, report };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  emit();
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
  emit();
}
