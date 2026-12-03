"use client";
// "Guide IA" button that opens the robot's popup on any page that has no other popup state.
import MuseumPopup, { usePopup } from "./Popup";
import { useMuseum } from "../lib/api";

export default function GuideButton({ className = "btn btn-secondary", data: given }) {
  const own = useMuseum();
  const data = given || own;
  const { popup, openStation, close } = usePopup();
  return (
    <>
      <button type="button" className={className} onClick={() => openStation("guide-ia")}>
        <span aria-hidden="true">🤖</span> Guide IA
      </button>
      <MuseumPopup popup={popup} data={data} onClose={close} />
    </>
  );
}
