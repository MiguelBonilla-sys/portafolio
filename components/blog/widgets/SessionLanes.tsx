"use client";

import { useState } from "react";
import type { Locale } from "@/i18n/routing";
import { RACE, REUSE, refreshRaceSteps, tokenReuseSteps, type Lane, type LaneStep } from "@/lib/explainers/session-lanes";
import WidgetFrame from "./WidgetFrame";
import diagram from "./Diagram.module.css";
import styles from "./SessionLanes.module.css";

const X = [218, 300, 400] as const; // token position: client, on the way, Redis
const Y = [58, 202] as const; // centre of each lane

type Copy = (typeof RACE | typeof REUSE)[Locale];

function SessionLanes({ copy: t, steps }: { copy: Copy; steps: (on: boolean) => LaneStep[] }) {
  const [on, setOn] = useState(false);
  const [step, setStep] = useState(0);
  const all = steps(on);
  const cur = all[step];
  const total = all.length;

  return (
    <WidgetFrame
      labels={{ legend: t.legend, stepOf: t.stepOf(step + 1, total), back: t.back, next: t.next, restart: t.restart, note: t.note }}
      step={step}
      total={total}
      onStep={(n) => setStep(Math.max(0, Math.min(total - 1, n)))}
      onReset={() => setStep(0)}
      toggle={{ label: t.switchLabel, on, onText: t.on, offText: t.off, onToggle: () => setOn((v) => !v) }}
      caption={cur.caption}
      autoPlay={{ play: t.play, pause: t.pause }}
    >
      <svg className={`${diagram.svg} ${styles.lanes}`} viewBox="0 0 640 260" role="img" aria-label={t.legend}>
        <title>{t.cover}</title>
        {Y.map((y) => (
          <line key={y} x1="184" y1={y} x2="436" y2={y} className={`${diagram.rail} ${styles.wire}`} />
        ))}

        <g className={`${diagram.node} ${cur.stored === null ? diagram.deleted : diagram.intact}`}>
          <rect x="440" y="24" width="188" height="212" />
          <text x="534" y="66">Redis</text>
          <text x="534" y="108" className={diagram.small}>{t.stored}</text>
          {cur.stored === null ? (
            <text x="534" y="178">{t.deleted}</text>
          ) : (
            <text key={cur.stored} x="534" y="190" className={styles.stored}>{cur.stored}</text>
          )}
        </g>

        {[cur.top, cur.bottom].map((l: Lane, i) => (
          <g key={i}>
            <g className={`${diagram.node} ${diagram.intact}`}>
              <rect x="12" y={Y[i] - 30} width="170" height="60" />
              <text x="97" y={Y[i] + 8} className={diagram.small}>{t.lanes[i]}</text>
            </g>
            {l.status && (
              <g key={l.status} className={l.status === "200" ? styles.ok : styles.refused}>
                <rect x="47" y={i === 0 ? 96 : 134} width="100" height="30" />
                <text x="97" y={i === 0 ? 118 : 156} className={diagram.small}>{l.status}</text>
              </g>
            )}
            <g className={`${styles.token} ${l.mark ? styles[l.mark] : ""}`} style={{ transform: `translate(${X[l.at]}px, ${Y[i]}px)` }}>
              <circle r="24" />
              <text y="9">{l.token}</text>
            </g>
          </g>
        ))}
      </svg>
    </WidgetFrame>
  );
}

export function RefreshRace({ locale }: { locale: Locale }) {
  return <SessionLanes copy={RACE[locale]} steps={(on) => refreshRaceSteps(locale, on)} />;
}

export function TokenReuse({ locale }: { locale: Locale }) {
  return <SessionLanes copy={REUSE[locale]} steps={(on) => tokenReuseSteps(locale, on)} />;
}
