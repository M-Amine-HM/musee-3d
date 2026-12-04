"use client";
// Accessible popup built on the native <dialog> + showModal():
// the rest of the page becomes inert (focus is trapped), Escape closes,
// focus goes to the first control inside, and comes back to the opener on close.
import { useEffect, useId, useRef } from "react";
import styles from "./Modal.module.css";

export default function Modal({ open, title, onClose, media, size = "default", children }) {
  const ref = useRef(null);
  const openerRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      openerRef.current = document.activeElement;
      dialog.showModal();
      dialog.querySelector("[data-autofocus]")?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Restore focus once the dialog is closed (whatever closed it).
  useEffect(() => {
    if (open) return;
    const opener = openerRef.current;
    openerRef.current = null;
    if (opener && opener.isConnected && typeof opener.focus === "function") opener.focus();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`${styles.dialog}${size === "wide" ? ` ${styles.wide}` : ""}`}
      aria-labelledby={titleId}
      aria-modal="true"
      onCancel={(e) => {
        e.preventDefault(); // Escape: let React state close it
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // click on the backdrop
      }}
    >
      {open && media && <div className={styles.media}>{media}</div>}
      {open && (
        <div className={styles.inner}>
          <div className={styles.header}>
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
            <button type="button" className={`btn btn-secondary btn-small ${styles.close}`} onClick={onClose} data-autofocus>
              Fermer <span className={styles.kbd} aria-hidden="true">Échap</span>
            </button>
          </div>
          <div className={styles.body}>{children}</div>
        </div>
      )}
    </dialog>
  );
}
