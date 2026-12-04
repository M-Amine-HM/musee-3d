// /verification: direct page of the BGH challenge "Data Detective" (same component as the ticket-desk popup).
import Link from "next/link";
import { ArrowLeft, LayoutList } from "lucide-react";
import DataDetective from "../../components/DataDetective";

export const metadata = {
  title: "Vérification des données — Musée du Futur 2046",
  description: "Data Detective : d'où vient le chiffre « Visiteurs aujourd'hui » ? Rejouez une incohérence et tracez votre décision.",
};

export default function VerificationPage() {
  return (
    <div className="museum-skin museum-page">
      <header style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between", alignItems: "center", maxWidth: 820, margin: "0 auto", padding: "16px" }}>
        <Link href="/" style={{ fontFamily: "var(--font-heading)", fontWeight: 700, textDecoration: "none" }}>Musée du Futur 2046</Link>
        <nav aria-label="Navigation principale" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link href="/musee" className="btn btn-secondary btn-small"><ArrowLeft size={18} aria-hidden="true" /> Retour au musée</Link>
          <Link href="/classique" className="btn btn-secondary btn-small"><LayoutList size={18} aria-hidden="true" /> Vue classique</Link>
        </nav>
      </header>
      <main id="contenu" style={{ maxWidth: 820, margin: "0 auto", padding: "0 16px 48px" }}>
        <p className="cartel-label">Défi partenaire · BGH</p>
        <h1>Data Detective : vérifier un chiffre</h1>
        <DataDetective standalone />
      </main>
    </div>
  );
}
