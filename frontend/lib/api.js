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
