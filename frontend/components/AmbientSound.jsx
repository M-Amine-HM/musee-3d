"use client";
// Plays the ambient pad while the visit is running and the "Son" setting is on.
import { useEffect } from "react";
import { useMuseumStore } from "../lib/store";
import { startAmbient, stopAmbient } from "../lib/sound";

export default function AmbientSound({ active }) {
  const on = useMuseumStore((s) => s.settings.sound);
  useEffect(() => {
    if (on && active) startAmbient();
    else stopAmbient();
  }, [on, active]);
  useEffect(() => () => stopAmbient(), []); // leaving the page
  return null;
}
