"use client";
// Mounted once in the root layout: loads the museum data, restores saved progress/settings,
// and renders the one popup of the site (driven by the store) + the discovery reward.
import { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { useReducedMotion } from "../lib/useReducedMotion";
import { fetchMuseum } from "../lib/api";
import { useMuseumStore } from "../lib/store";
import PopupHost from "./Popup";
import DiscoveryToast from "./DiscoveryToast";

export default function Providers({ children }) {
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    useMuseumStore.persist.rehydrate();
    let alive = true;
    fetchMuseum().then((data) => alive && useMuseumStore.getState().setData(data));
    return () => {
      alive = false;
    };
  }, []);
  // reduced motion: every framer-motion animation becomes instant
  return (
    <MotionConfig reducedMotion="user" transition={reducedMotion ? { duration: 0 } : undefined}>
      {children}
      <PopupHost />
      <DiscoveryToast />
    </MotionConfig>
  );
}
