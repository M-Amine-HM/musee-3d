"use client";
// Data Detective (BGH): one displayed result ("Visiteurs aujourd'hui"), its source data and rule,
// replayable inconsistencies (before / after correction) and a traceable user decision.
import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import { AlertTriangle, Maximize2, Search, Trash2 } from "lucide-react";
import ticketData from "../data/tickets.json";
import styles from "./DataDetective.module.css";

const STORAGE_KEY = "musee-verification-history";
const { tickets, opening, soldNotScanned } = ticketData;

/** Counting rule: one scanned ticket = one visitor. */
export const countTickets = (rows) => rows.length;

function analyse() {
  const seen = new Set();
  const duplicates = []; // the second scan of an id
  for (const t of tickets) {
    if (seen.has(t.id)) duplicates.push(t);
    seen.add(t.id);
  }
  const impossible = tickets.filter((t) => t.time < opening);
  const initial = countTickets(tickets);
  return {
    initial,
    duplicates,
    impossible,
    cases: [
      {
        id: "doublon",
        label: "Billet compté deux fois",
        after: initial - duplicates.length,
        why: `Le billet ${duplicates[0]?.id} a été scanné deux fois à ${duplicates[0]?.time} : une seule personne est entrée, on retire la 2ᵉ lecture.`,
      },
      {
        id: "manquant",
        label: "Billet manquant",
        after: initial + soldNotScanned.length,
        why: `Le billet ${soldNotScanned[0]?.id} est ${soldNotScanned[0]?.note} : le visiteur est bien entré, on l'ajoute.`,
      },
      {
        id: "horaire",
        label: "Horaire impossible",
        after: initial - impossible.length,
        why: `Le billet ${impossible[0]?.id} est scanné à ${impossible[0]?.time}, avant l'ouverture (${opening}) : lecture de test, on la retire du total.`,
      },
    ],
  };
}

function loadHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export default function DataDetective({ station, standalone = false }) {
  const a = useMemo(analyse, []);
  const [caseId, setCaseId] = useState("doublon");
  const [choice, setChoice] = useState("accepte");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [history, setHistory] = useState([]);
  const uid = useId();
  const current = a.cases.find((c) => c.id === caseId);
  const dupIds = new Set(a.duplicates.map((t) => t.id));

  useEffect(() => setHistory(loadHistory()), []);

  const persist = (list) => {
    setHistory(list);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      /* private mode: the history stays in memory */
    }
  };

  const save = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError("Le motif est obligatoire pour enregistrer une décision.");
      return;
    }
    setError("");
    const entry = {
      at: new Date().toISOString(),
      caseLabel: current.label,
      choice: choice === "accepte" ? "Correction acceptée" : "Laissée à vérifier",
      from: a.initial,
      to: choice === "accepte" ? current.after : a.initial,
      reason: reason.trim().slice(0, 300),
    };
    persist([entry, ...history]);
    setReason("");
    setStatus(`Décision enregistrée : ${entry.choice} (${entry.caseLabel}).`);
  };

  return (
    <div className={`museum-skin ${styles.root}`}>
      <header className={styles.result}>
        <div>
          <p className="cartel-label">Billetterie · résultat affiché</p>
          <p className={styles.number} aria-label={`${a.initial} visiteurs aujourd'hui`}>
            {a.initial}
          </p>
          <p className={styles.caption}>Visiteurs aujourd&apos;hui</p>
        </div>
        {!standalone && (
          <Link href="/verification" className="btn btn-secondary btn-small">
            <Maximize2 size={16} aria-hidden="true" /> Plein écran
          </Link>
        )}
      </header>

      <section className={`plaque ${styles.block}`} aria-labelledby={`${uid}-src`}>
        <h2 id={`${uid}-src`}>1. D&apos;où vient ce chiffre ?</h2>
        <p>
          <strong>Règle de calcul :</strong> nombre de billets scannés aujourd&apos;hui (une lecture = un visiteur).
          Source : {tickets.length} lectures du portique, ouverture à {opening}.
        </p>
        <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Billets scannés aujourd'hui (défilement)">
          <table className={styles.table}>
            <caption className="visually-hidden">Billets scannés aujourd&apos;hui</caption>
            <thead>
              <tr>
                <th scope="col">Billet</th>
                <th scope="col">Heure</th>
                <th scope="col">Salle</th>
                <th scope="col">Type</th>
                <th scope="col">Contrôle</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t, i) => {
                const dup = dupIds.has(t.id);
                const late = t.time < opening;
                return (
                  <tr key={`${t.id}-${i}`} className={dup || late ? styles.flag : undefined}>
                    <th scope="row">{t.id}</th>
                    <td>{t.time}</td>
                    <td>{t.room}</td>
                    <td>{t.type}</td>
                    <td>
                      {dup && (
                        <span>
                          <AlertTriangle size={14} aria-hidden="true" /> Doublon (scanné 2 fois)
                        </span>
                      )}
                      {late && (
                        <span>
                          <AlertTriangle size={14} aria-hidden="true" /> Horaire avant ouverture
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`plaque ${styles.block}`} aria-labelledby={`${uid}-replay`}>
        <h2 id={`${uid}-replay`}>2. Rejouer une incohérence</h2>
        <div className={styles.cases} role="group" aria-label="Cas d'incohérence">
          {a.cases.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`btn btn-secondary btn-small ${c.id === caseId ? styles.activeCase : ""}`}
              aria-pressed={c.id === caseId}
              onClick={() => setCaseId(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className={styles.compare} aria-live="polite">
          <div>
            <p className="cartel-label">Résultat initial</p>
            <p className={styles.counter}>{a.initial}</p>
          </div>
          <span aria-hidden="true" className={styles.arrow}>→</span>
          <div>
            <p className="cartel-label">Après correction</p>
            <p className={styles.counter}>{current.after}</p>
          </div>
          <p className={styles.why}>
            <Search size={16} aria-hidden="true" /> {current.why} ({a.initial} → {current.after},{" "}
            {current.after - a.initial > 0 ? "+" : ""}
            {current.after - a.initial}.)
          </p>
        </div>
      </section>

      <form className={`plaque ${styles.block}`} onSubmit={save} noValidate aria-labelledby={`${uid}-dec`}>
        <h2 id={`${uid}-dec`}>3. Votre décision</h2>
        <p className={styles.sub}>Cas : <strong>{current.label}</strong></p>
        <fieldset className={styles.fieldset}>
          <legend className="visually-hidden">Choix</legend>
          <label>
            <input type="radio" name={`${uid}-c`} checked={choice === "accepte"} onChange={() => setChoice("accepte")} /> Accepter la correction ({a.initial} → {current.after})
          </label>
          <label>
            <input type="radio" name={`${uid}-c`} checked={choice === "verifier"} onChange={() => setChoice("verifier")} /> Laisser à vérifier (le chiffre reste {a.initial})
          </label>
        </fieldset>
        <label htmlFor={`${uid}-reason`} className={styles.fieldLabel}>Motif (obligatoire)</label>
        <textarea
          id={`${uid}-reason`}
          className={styles.input}
          rows={2}
          maxLength={300}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? `${uid}-err` : undefined}
        />
        {error && (
          <p id={`${uid}-err`} role="alert" className={styles.error}>
            <AlertTriangle size={16} aria-hidden="true" /> {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary">Enregistrer</button>
        <p role="status" className={styles.status}>{status}</p>
      </form>

      <section className={`plaque ${styles.block}`} aria-labelledby={`${uid}-hist`}>
        <h2 id={`${uid}-hist`}>4. Historique des décisions</h2>
        {history.length === 0 ? (
          <p className={styles.sub}>Aucune décision enregistrée.</p>
        ) : (
          <>
            <ol className={styles.ledger}>
              {history.map((h, i) => (
                <li key={`${h.at}-${i}`}>
                  <time dateTime={h.at}>{new Date(h.at).toLocaleString("fr-FR")}</time>
                  <strong>{h.caseLabel}</strong> — {h.choice} ({h.from} → {h.to})
                  <span className={styles.reason}>Motif : {h.reason}</span>
                </li>
              ))}
            </ol>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => { persist([]); setStatus("Historique effacé."); }}>
              <Trash2 size={16} aria-hidden="true" /> Effacer l&apos;historique
            </button>
          </>
        )}
      </section>
    </div>
  );
}
