"use client";
// Touch controls for the 3D museum (only on touch devices): a virtual joystick (analog, same movement
// input as the keyboard), an "E" interact button and a "Courir" toggle.
import { useEffect, useRef, useState } from "react";
import { Footprints, Hand } from "lucide-react";
import { touchInput } from "../lib/live";
import { useTouch } from "../lib/useTouch";
import styles from "./TouchControls.module.css";

const RADIUS = 48; // px the knob can travel
const DEAD = 0.14;

export default function TouchControls({ near, enabled }) {
  const touch = useTouch();
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [run, setRun] = useState(false);
  const base = useRef(null);
  const activeId = useRef(null);

  const reset = () => {
    activeId.current = null;
    touchInput.x = 0;
    touchInput.y = 0;
    setKnob({ x: 0, y: 0 });
  };
  useEffect(() => {
    if (!enabled) reset();
  }, [enabled]);
  useEffect(() => {
    touchInput.run = run && enabled;
    return () => {
      touchInput.run = false;
    };
  }, [run, enabled]);
  useEffect(() => () => reset(), []);

  if (!touch || !enabled) return null;

  const move = (e) => {
    if (activeId.current !== e.pointerId) return;
    const r = base.current.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS;
      dy = (dy / len) * RADIUS;
    }
    setKnob({ x: dx, y: dy });
    const sx = dx / RADIUS;
    const sy = -dy / RADIUS; // up = forward
    const m = Math.hypot(sx, sy);
    if (m < DEAD) {
      touchInput.x = 0;
      touchInput.y = 0;
    } else {
      touchInput.x = sx;
      touchInput.y = sy;
    }
  };
  const interact = () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "e" })); // same as pressing E

  return (
    <>
      <p className={styles.hint}>Joystick pour marcher · Bouton E pour interagir</p>
      <div
        ref={base}
        className={styles.stick}
        role="group"
        aria-label="Joystick pour marcher"
        onPointerDown={(e) => {
          activeId.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerMove={move}
        onPointerUp={reset}
        onPointerCancel={reset}
      >
        <span className={styles.knob} style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} aria-hidden="true" />
      </div>
      <div className={styles.buttons}>
        <button
          type="button"
          className={`${styles.btn} ${run ? styles.on : ""}`}
          aria-label="Courir"
          aria-pressed={run}
          onClick={() => setRun((r) => !r)}
        >
          <Footprints size={22} aria-hidden="true" />
          <span>Courir</span>
        </button>
        <button
          type="button"
          className={`${styles.btn} ${styles.big} ${near ? styles.ready : ""}`}
          aria-label={near ? `Interagir : ${near.label}` : "Interagir (touche E)"}
          onClick={interact}
        >
          <Hand size={26} aria-hidden="true" />
          <span>E</span>
        </button>
      </div>
    </>
  );
}
