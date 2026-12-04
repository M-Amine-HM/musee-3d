"use client";
// "Guide IA" button that opens the robot's popup on any page that has no other popup state.
import { useRouter } from "next/navigation";
import MuseumPopup, { usePopup } from "./Popup";
import { useMuseum } from "../lib/api";

export default function GuideButton({ className = "btn btn-secondary", data: given, label = "Guide IA" }) {
  const own = useMuseum();
  const data = given || own;
  const router = useRouter();
  const { popup, openStation, openInvention, close } = usePopup();

  const handleLocate = (target) => {
    close();
    if (target?.id) {
      router.push(`/musee?locate=${encodeURIComponent(target.id)}`);
    }
  };

  return (
    <>
      <button type="button" className={className} onClick={() => openStation("guide-ia")}>
        <span aria-hidden="true">🤖</span> {label}
      </button>
      <MuseumPopup
        popup={popup}
        data={data}
        onClose={close}
        onAskGuide={(exhibitId) => openStation("guide-ia", { exhibitId })}
        onLocateExhibit={handleLocate}
        onOpenInvention={openInvention}
      />
    </>
  );
}
