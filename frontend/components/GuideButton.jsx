"use client";
// "Guide IA" button: opens the copilot (the guide-ia station) from any page.
import { Bot } from "lucide-react";
import { openGuide } from "../lib/store";

// The text is `children` or `label` (both work); default "Guide IA".
export default function GuideButton({ className = "btn btn-secondary", context, label, children }) {
  return (
    <button type="button" className={className} onClick={() => openGuide(context)}>
      <Bot size={20} aria-hidden="true" /> {children ?? label ?? "Guide IA"}
    </button>
  );
}
