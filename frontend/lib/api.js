"use client";
// Fetch helpers for the Express API, with a local copy of the data as fallback.
import { useMuseumStore } from "./store";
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
 * React hook: the museum data. It starts with the local copy (no blank screen);
 * <Providers> swaps in the API data. `offline` is true if the API could not be reached.
 */
export function useMuseum() {
  return useMuseumStore((s) => s.data);
}

/** Small lookup helpers. */
export const byId = (list, id) => list.find((x) => x.id === id);
