"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "musee-futur-progress-v1";
const EVENT_NAME = "musee-futur-progress-change";
export const DISCOVERY_REWARD = 5;
export const LOST_ROOM_DISCOVERY_GOAL = 5;
export const LOST_ROOM_TOKEN_GOAL = 125;

const ProgressContext = createContext(null);

function normalizeProgress(value) {
  const discovered = Array.isArray(value?.discovered)
    ? [...new Set(value.discovered.filter((id) => typeof id === "string"))]
    : [];
  const tokens = Number.isFinite(value?.tokens) && value.tokens >= 0 ? Math.floor(value.tokens) : 100;
  const lostRoomUnlocked = !!value?.lostRoomUnlocked || (
    discovered.length >= LOST_ROOM_DISCOVERY_GOAL && tokens >= LOST_ROOM_TOKEN_GOAL
  );
  return { discovered, tokens, lostRoomUnlocked };
}

function readProgress() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? normalizeProgress(JSON.parse(stored)) : { discovered: [], tokens: 100, lostRoomUnlocked: false };
  } catch {
    return { discovered: [], tokens: 100, lostRoomUnlocked: false };
  }
}

export function ProgressProvider({ children }) {
  const [progress, setProgress] = useState({ discovered: [], tokens: 100, lostRoomUnlocked: false });
  const current = useRef(progress);

  const publish = useCallback((next) => {
    const normalized = normalizeProgress(next);
    current.current = normalized;
    setProgress(normalized);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // The visit still works when browser storage is disabled or full.
    }
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: normalized }));
  }, []);

  useEffect(() => {
    const sync = (event) => {
      const next = event?.detail || readProgress();
      current.current = next;
      setProgress(next);
    };
    current.current = readProgress();
    setProgress(current.current);
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const spendTokens = useCallback((amount) => {
    const value = Math.floor(Number(amount));
    if (!Number.isFinite(value) || value <= 0 || current.current.tokens < value) return false;
    publish({ ...current.current, tokens: current.current.tokens - value });
    return true;
  }, [publish]);

  const earnTokens = useCallback((amount) => {
    const value = Math.floor(Number(amount));
    if (!Number.isFinite(value) || value <= 0) return false;
    publish({ ...current.current, tokens: current.current.tokens + value });
    return true;
  }, [publish]);

  const discover = useCallback((id) => {
    if (typeof id !== "string" || current.current.discovered.includes(id)) return false;
    publish({
      ...current.current,
      discovered: [...current.current.discovered, id],
      tokens: current.current.tokens + DISCOVERY_REWARD,
    });
    return true;
  }, [publish]);

  const value = {
    tokens: progress.tokens,
    discovered: progress.discovered,
    discover,
    earnTokens,
    spendTokens,
    lostRoomUnlocked: progress.lostRoomUnlocked,
  };

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const value = useContext(ProgressContext);
  if (!value) throw new Error("useProgress doit être utilisé dans ProgressProvider");
  return value;
}
