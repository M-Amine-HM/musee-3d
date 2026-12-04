"use client";
// Fetch helpers for the Express API, with a local copy of the data as fallback.
import { useEffect, useState } from "react";
import localData from "./museum-data.json"; // copy of backend/data/museum.json (npm run sync-data)

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001").replace(/\/$/, "");

async function getJson(path, timeoutMs = 4000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_URL}${path}`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export const getRooms = () => getJson("/api/rooms");
export const getInventions = (room) => getJson(room ? `/api/inventions?room=${encodeURIComponent(room)}` : "/api/inventions");
export const getStations = () => getJson("/api/stations");
export const getAiStatus = () => getJson("/api/ai/status", 3000);

/** Sends a visitor question to the secure backend AI guide endpoint (never exposes API keys). */
export async function askAiGuide({ message, exhibitId = null, history = [], currentPos = null, simulateDegraded = false }) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(`${API_URL}/api/ai/guide`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        exhibitId,
        history,
        currentPos,
        simulateDegraded,
      }),
      signal: ctrl.signal,
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(payload.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.degraded = Boolean(payload.degraded);
      throw err;
    }
    return payload;
  } finally {
    clearTimeout(timer);
  }
}

/** Loads everything from the API; falls back to the local copy if the API is unreachable. */
export async function fetchMuseum() {
  try {
    const [rooms, inventions, stations] = await Promise.all([getRooms(), getInventions(), getStations()]);
    return { rooms, inventions, stations, offline: false };
  } catch (err) {
    console.warn("API injoignable, données locales utilisées :", err.message);
    return { ...localData, offline: true };
  }
}

/**
 * React hook: renders the local data at once (no blank screen),
 * then swaps in the API data. `offline` is true if the API could not be reached.
 */
export function useMuseum() {
  const [state, setState] = useState({ ...localData, offline: false, loading: true });
  useEffect(() => {
    let alive = true;
    fetchMuseum().then((data) => alive && setState({ ...data, loading: false }));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

/** Small lookup helpers. */
export const byId = (list, id) => list.find((x) => x.id === id);
