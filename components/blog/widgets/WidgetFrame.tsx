"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import styles from "./Widget.module.css";

export type FrameLabels = { legend: string; stepOf: string; back: string; next: string; restart: string; note: string };

const STEP_MS = 2200;
const LAST_STEP_MS = 4000;
const REDUCED = "(prefers-reduced-motion: reduce)";
const onReducedChange = (notify: () => void) => {
  const query = matchMedia(REDUCED);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

/**
 * Marco común de los explicadores: contador de pasos, interruptor, dibujo, leyenda, controles y nota.
 * Cada explicador pone su dibujo y sus pasos; el marco pone la interacción y la accesibilidad.
 */
export default function WidgetFrame({
  labels,
  step,
  total,
  onStep,
  onReset,
  toggle,
  caption,
  decision,
  autoPlay,
  children,
}: {
  labels: FrameLabels;
  step: number;
  total: number;
  onStep: (n: number) => void;
  onReset: () => void;
  toggle: { label: string; on: boolean; onText: string; offText: string; onToggle: () => void };
  caption: string;
  /** Si hay algo que decidir en este paso, reemplaza los controles y bloquea avanzar */
  decision?: ReactNode;
  /** Steps advance on their own while the drawing is on screen. Off until asked for when the reader reduces motion */
  autoPlay?: { play: string; pause: string };
  children: ReactNode;
}) {
  const reduced = useSyncExternalStore(onReducedChange, () => matchMedia(REDUCED).matches, () => true);
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [inView, setInView] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const playing = Boolean(autoPlay) && (chosen ?? !reduced);

  useEffect(() => {
    if (!autoPlay || !frame.current) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.5 });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, [autoPlay]);

  useEffect(() => {
    if (!playing || !inView) return;
    const last = step === total - 1;
    const timer = setTimeout(() => onStep(last ? 0 : step + 1), last ? LAST_STEP_MS : STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, inView, step, total, onStep]);

  // Moving by hand stops the automatic playback
  const go = (n: number) => {
    setChosen(false);
    onStep(n);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target instanceof HTMLElement && e.target.closest("button")) return; // los botones tienen su propio teclado
    if (e.key === "ArrowRight" && !decision) go(step + 1);
    if (e.key === "ArrowLeft") go(step - 1);
  };
  return (
    <figure className={styles.widget}>
      <div ref={frame} className={styles.frame} role="group" aria-label={labels.legend} tabIndex={0} onKeyDown={onKey}>
        <div className={styles.top}>
          <span className={`data ${styles.stepLabel}`}>{labels.stepOf}</span>
          <button type="button" role="switch" aria-checked={toggle.on} className={styles.switch} onClick={toggle.onToggle}>
            <span>{toggle.label}</span>
            <strong>{toggle.on ? toggle.onText : toggle.offText}</strong>
          </button>
        </div>
        {children}
        {/* Announced only when the reader moves the steps: a playing diagram must not talk over the article */}
        <p className={styles.caption} aria-live={playing ? "off" : "polite"}>
          {caption}
        </p>
        {decision ?? (
          <div className={styles.controls}>
            {autoPlay && (
              <button type="button" className="btn btn-ghost" onClick={() => setChosen(!playing)}>
                {playing ? autoPlay.pause : autoPlay.play}
              </button>
            )}
            <button type="button" className="btn btn-ghost" onClick={() => go(step - 1)} disabled={step === 0}>
              {labels.back}
            </button>
            {step < total - 1 ? (
              <button type="button" className="btn btn-primary" onClick={() => go(step + 1)}>
                {labels.next}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setChosen(false);
                  onReset();
                }}
              >
                {labels.restart}
              </button>
            )}
          </div>
        )}
      </div>
      <figcaption className={styles.note}>{labels.note}</figcaption>
    </figure>
  );
}

export { styles as frameStyles };
