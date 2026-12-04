"use client";
import { useEffect, useState } from "react";

/** true on touch devices (coarse pointer or touch events); false on the server and on desktop. */
export function useTouch() {
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    setTouch(window.matchMedia?.("(pointer: coarse)").matches || "ontouchstart" in window);
  }, []);
  return touch;
}
