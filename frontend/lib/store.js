"use client";
// Shared state of the whole site (zustand), instead of passing props down through every component.
//   currentRoom          id of the room the visitor is in (3D)
//   discoveredInventions ids of the inventions already opened        (saved in localStorage)
//   openPopup            { type: "invention" | "station" | "room", id, context? } | null
//   settings             { sound, minimap, onboardingSeen }           (saved in localStorage)
//   data                 museum data (rooms, inventions, stations), loaded once by <Providers>
//   guideTarget          exhibit the Guide IA is leading the visitor to (3D route + HUD bar) | null
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import localData from "./museum-data.json";
import { withThemeColors } from "./theme";
import { getExhibitSpatialMap } from "./guideLocal";
import { playerLive } from "./live";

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
        if (get().discoveredInventions.includes(id)) return;
        set((s) => ({ discoveredInventions: [...s.discoveredInventions, id], lastDiscovered: { id, at: Date.now() } }));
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

      settings: { sound: false, minimap: true, onboardingSeen: false },
      setSetting: (key, value) => set((s) => ({ settings: { ...s.settings, [key]: value } })),
    }),
    {
      name: "musee-2046",
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ discoveredInventions: s.discoveredInventions, settings: s.settings }),
      merge: (saved, current) => ({
        ...current,
        discoveredInventions: Array.isArray(saved?.discoveredInventions) ? saved.discoveredInventions : [],
        settings: { ...current.settings, ...(saved?.settings ?? {}) },
      }),
      skipHydration: true, // read localStorage after the first render (<Providers>), so server and client HTML match
    }
  )
);

/** Shortcuts used by buttons all over the site. */
export const openStation = (id, context) => useMuseumStore.getState().showPopup({ type: "station", id, context });
export const openInvention = (id) => useMuseumStore.getState().showPopup({ type: "invention", id });
export const openGuide = (context) => openStation("guide-ia", context);
