"use client";
// The Roue du Futur reads tokens/discoveries from localStorage (zustand persist):
// load it in the browser only, so the page never shows server-side default values.
import dynamic from "next/dynamic";

const RoueDuFutur = dynamic(() => import("../../components/challenges/RoueDuFutur"), {
  ssr: false,
  loading: () => <p role="status">Chargement de la Roue du Futur…</p>,
});

export default function RoueClient({ station }) {
  return <RoueDuFutur station={station} standalone />;
}
