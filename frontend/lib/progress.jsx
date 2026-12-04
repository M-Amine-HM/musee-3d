"use client";
// Roue du Futur progress API (tokens, discoveries, Salle des Souvenirs Perdus), backed by the
// shared zustand store so the 3D museum, the classic view and the Roue all see the same discoveries.
// Saved in localStorage by the store (key "musee-2046"); restored by <Providers>.
import { useShallow } from "zustand/react/shallow";
import { useMuseumStore } from "./store";

export { DISCOVERY_REWARD, LOST_ROOM_DISCOVERY_GOAL, LOST_ROOM_TOKEN_GOAL } from "./store";

/** Kept for compatibility: the store needs no provider. */
export function ProgressProvider({ children }) {
  return children;
}

export function useProgress() {
  return useMuseumStore(
    useShallow((s) => ({
      tokens: s.tokens,
      discovered: s.discoveredInventions,
      discover: s.discover,
      earnTokens: s.earnTokens,
      spendTokens: s.spendTokens,
      lostRoomUnlocked: s.lostRoomUnlocked,
    }))
  );
}
