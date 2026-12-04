// Three-month plan (Dec 2026 to Mar 2027): what the Monday message asks about. Data, not logic: edit the dates or blocks here.
// This repo is public: only technical topics belong here. The rest of the plan lives in docs/job-search/ (excluded from git).
import { dateIn } from "./lib/text.ts";

/** First Monday of the plan */
export const PLAN_START = "2026-12-07";

interface Block {
  /** Last week of the block (1-based): the week the article about it is due */
  to: number;
  focus: string;
  /** What the article is about when the block closes */
  post: string;
}

export const BLOCKS: Block[] = [
  { to: 3, focus: "evals del Content Engine", post: "cómo evalúo las guardias de cifras del Content Engine" },
  { to: 6, focus: "trazas con LangSmith, compuerta de CI en el eval y servidor MCP de RAG_AGENTS", post: "la compuerta de CI y las trazas del Content Engine" },
  { to: 10, focus: "despliegue de un proyecto en AWS con GitHub Actions", post: "el despliegue en AWS con GitHub Actions" },
  { to: 13, focus: "balance de los tres meses", post: "qué aprendí en estos tres meses" },
];

export interface PlanWeek {
  n: number;
  focus: string;
  /** Last week of its block */
  closes: boolean;
  post: string;
}

export function planWeek(now: Date, timeZone: string): PlanWeek | null {
  const days = Math.floor((Date.parse(`${dateIn(timeZone, now)}T00:00:00Z`) - Date.parse(`${PLAN_START}T00:00:00Z`)) / 86_400_000);
  const n = Math.floor(days / 7) + 1;
  const block = days >= 0 ? BLOCKS.find((b) => n <= b.to) : undefined;
  return block ? { n, focus: block.focus, closes: n === block.to, post: block.post } : null;
}

export function planMessage(w: PlanWeek): string {
  const head = `Plan de 3 meses · semana ${w.n} de ${BLOCKS[BLOCKS.length - 1].to}\nFoco: ${w.focus}.`;
  return w.closes
    ? `${head}\n\nEsta semana cierra el bloque. Cuando lo termines, mándame notas de lo que hiciste (qué funcionó, qué falló, números) y armo el borrador del artículo sobre «${w.post}». Te aviso cuando esté listo: no se publica nada sin tu OK. El post de LinkedIn lo reescribes tú; al aprobar, pídeme solo «publica el blog».`
    : `${head}\n\nSi hay algo para contar, mándame notas y lo guardo para el artículo del cierre del bloque.`;
}
