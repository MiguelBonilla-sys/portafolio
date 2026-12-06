import type { Locale } from "@/i18n/routing";
import { explainerOutline, type WidgetId } from "@/lib/explainers";
import styles from "./Widget.module.css";

/** Every step of an explainer as plain text, under the interactive drawing (a text alternative that shows all of it at once) */
export default function WidgetOutline({ id, locale }: { id: WidgetId; locale: Locale }) {
  const { title, runs } = explainerOutline(id, locale);
  return (
    <details className={styles.outline}>
      <summary>{title}</summary>
      {runs.map((run) => (
        <div key={run.label}>
          <p className={styles.outlineLabel}>{run.label}</p>
          <ol>
            {run.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      ))}
    </details>
  );
}
