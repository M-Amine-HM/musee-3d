"use client";
// Shared state of the whole site (zustand), instead of passing props down through every component.
//   currentRoom          id of the room the visitor is in (3D)
//   discoveredInventions ids of the inventions already opened        (saved in localStorage)
//   tokens, lostRoomUnlocked  Roue du Futur wallet (virtual "Jetons du Futur") + Salle des Souvenirs Perdus (saved)
//   openPopup            { type: "invention" | "station" | "room", id, context? } | null
//   settings             { sound, minimap, onboardingSeen, quality }  (saved in localStorage)
//                        quality: "auto" (default) | "high" | "eco" — 3D rendering quality
//   autoEco              auto quality dropped to eco because the fps stayed low (not saved)
//   data                 museum data (rooms, inventions, stations), loaded once by <Providers>
//   guideTarget          exhibit the Guide IA is leading the visitor to (3D route + HUD bar) | null
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import localData from "./museum-data.json";
import { withThemeColors } from "./theme";
import { getExhibitSpatialMap } from "./guideLocal";
import { playerLive } from "./live";

export const START_TOKENS = 100;
export const DISCOVERY_REWARD = 5; // Jetons du Futur for each first discovery
export const LOST_ROOM_DISCOVERY_GOAL = 5;
export const LOST_ROOM_TOKEN_GOAL = 125;
const unlocks = (discovered, tokens) =>
  discovered.length >= LOST_ROOM_DISCOVERY_GOAL && tokens >= LOST_ROOM_TOKEN_GOAL;
const toAmount = (n) => {
  const v = Math.floor(Number(n));
  return Number.isFinite(v) && v > 0 ? v : 0;
};

// localStorage can throw (private mode, blocked cookies, quota): never let that break the museum
const safeStorage = {
  getItem: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  setItem: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
  removeItem: (k) => {
    try {
      localStorage.removeItem(k);
    } catch {}
  },
};

// element that had the focus when the popup opened; focus goes back to it on close
let opener = null;
export function takeOpener() {
  const el = opener;
  opener = null;
  return el;
}

export const useMuseumStore = create(
  persist(
    (set, get) => ({
      data: { ...withThemeColors(localData), offline: false, loading: true },
      setData: (data) => set({ data: { ...withThemeColors(data), loading: false } }),

      currentRoom: "hall",
      setCurrentRoom: (id) => get().currentRoom !== id && set({ currentRoom: id }),

      discoveredInventions: [],
      lastDiscovered: null, // { id, at } — the invention discovered most recently (reward animation)
      discover: (id) => {
        if (typeof id !== "string" || get().discoveredInventions.includes(id)) return false;
        set((s) => {
          const discoveredInventions = [...s.discoveredInventions, id];
          const tokens = s.tokens + DISCOVERY_REWARD;
          return {
            discoveredInventions,
            tokens,
            lostRoomUnlocked: s.lostRoomUnlocked || unlocks(discoveredInventions, tokens),
            lastDiscovered: { id, at: Date.now() },
          };
        });
        return true;
      },

      // Roue du Futur wallet: virtual tokens only (no purchase, no real money)
      tokens: START_TOKENS,
      lostRoomUnlocked: false, // once unlocked, the Salle des Souvenirs Perdus stays open
      earnTokens: (amount) => {
        const v = toAmount(amount);
        if (!v) return false;
        set((s) => {
          const tokens = s.tokens + v;
          return { tokens, lostRoomUnlocked: s.lostRoomUnlocked || unlocks(s.discoveredInventions, tokens) };
        });
        return true;
      },
      spendTokens: (amount) => {
        const v = toAmount(amount);
        if (!v || get().tokens < v) return false;
        set((s) => ({ tokens: s.tokens - v }));
        return true;
      },

      openPopup: null,
      showPopup: (popup) => {
        if (!get().openPopup && typeof document !== "undefined") opener = document.activeElement;
        set({ openPopup: popup });
        if (popup?.type === "invention") get().discover(popup.id); // opening a frame = discovering it
      },
      closePopup: () => set({ openPopup: null }),

      // Guide IA "Me guider" / "Localiser": route from where the visitor stands to an exhibit
      guideTarget: null,
      locateExhibit: (target) => {
        const entry = target?.id ? getExhibitSpatialMap(get().data)[target.id] : null;
        if (!entry?.interact) return false;
        set({
          guideTarget: {
            id: entry.id,
            name: entry.name,
            roomId: entry.roomId,
            roomName: entry.room?.name,
            interact: entry.interact,
            startPos: { x: playerLive.x, z: playerLive.z },
          },
          openPopup: null,
        });
        return true;
      },
      clearGuide: () => set({ guideTarget: null }),

      settings: { sound: false, minimap: true, onboardingSeen: false, quality: "auto" },
      autoEco: false,
      setAutoEco: (v) => get().autoEco !== v && set({ autoEco: v }),
      setSetting: (key, value) => set((s) => ({ settings: { ...s.settings, [key]: value } })),
    }),
    {
      name: "musee-2046",
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({
        discoveredInventions: s.discoveredInventions,
        settings: s.settings,
        tokens: s.tokens,
        lostRoomUnlocked: s.lostRoomUnlocked,
      }),
      merge: (saved, current) => {
        const discoveredInventions = Array.isArray(saved?.discoveredInventions)
          ? [...new Set(saved.discoveredInventions.filter((id) => typeof id === "string"))]
          : [];
        const tokens = Number.isFinite(saved?.tokens) && saved.tokens >= 0 ? Math.floor(saved.tokens) : START_TOKENS;
        return {
          ...current,
          discoveredInventions,
          tokens,
          lostRoomUnlocked: !!saved?.lostRoomUnlocked || unlocks(discoveredInventions, tokens),
          settings: { ...current.settings, ...(saved?.settings ?? {}) },
        };
      },
      skipHydration: true, // read localStorage after the first render (<Providers>), so server and client HTML match
    }
  )
);

export const QUALITY_MODES = ["auto", "high", "eco"];
/** 3D quality actually used: "high" or "eco" ("auto" = high until the fps stays low). */
export const useEffectiveQuality = () =>
  useMuseumStore((s) => {
    const q = s.settings.quality;
    if (q === "high" || q === "eco") return q;
    return s.autoEco ? "eco" : "high";
  });

/** Shortcuts used by buttons all over the site. */
export const openStation = (id, context) => useMuseumStore.getState().showPopup({ type: "station", id, context });
export const openInvention = (id) => useMuseumStore.getState().showPopup({ type: "invention", id });
export const openGuide = (context) => openStation("guide-ia", context);
