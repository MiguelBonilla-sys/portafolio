"use client";

import { useRef, useState, type RefObject } from "react";
import { useWebMCP } from "use-webmcp-tool";
import { EMAIL, GITHUB_URL, LINKEDIN_URL, UPWORK_URL, X_URL } from "@/lib/content";
import { CONTACT_LIMITS, contactErrors, type ContactValues } from "@/lib/contact";
import SectionHeader from "@/components/ui/SectionHeader";
import type messagesEs from "@/messages/es.json";
import styles from "./ContactSection.module.css";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  }
}

type FormStatus = "idle" | "loading" | "success" | "error";
type Field = keyof ContactValues;
type FieldErrors = Partial<Record<Field, string>>;

const contactItems = [
  { label: "Email", href: `mailto:${EMAIL}`, value: EMAIL },
  { label: "LinkedIn", href: LINKEDIN_URL, value: "in/miguel-bonilla-sys" },
  // Upwork profiles have no readable handle, only an id: show the profile name instead
  { label: "Upwork", href: UPWORK_URL, value: "Miguel Bonilla" },
  { label: "GitHub", href: GITHUB_URL, value: "MiguelBonilla-sys" },
  { label: "X", href: X_URL, value: "@_mangel14_" },
];

const contactToolSchema = {
  type: "object",
  properties: {
    name: { type: "string", minLength: 1, maxLength: 120, description: "Sender name" },
    email: { type: "string", format: "email", maxLength: 254, description: "Sender email address" },
    message: { type: "string", minLength: 10, maxLength: 5000, description: "Message draft for the visible contact form" },
  },
  required: ["name", "email", "message"],
  additionalProperties: false,
} as const;

function validate(data: ContactValues, t: (key: keyof ContactMessages) => string): FieldErrors {
  return Object.fromEntries(Object.entries(contactErrors(data)).map(([field, key]) => [field, t(key)]));
}

// Los textos llegan del servidor ya resueltos: así el cliente no carga el formateador de next-intl
export type ContactMessages = (typeof messagesEs)["contact"];

// Solo en la portada: un agente del navegador puede rellenar el formulario visible, nunca enviarlo
function PrepareContactTool({
  formRef,
  status,
  setErrors,
  t,
}: {
  formRef: RefObject<HTMLFormElement | null>;
  status: FormStatus;
  setErrors: (errors: FieldErrors) => void;
  t: (key: keyof ContactMessages) => string;
}) {
  useWebMCP({
    name: "prepare_contact_message",
    description: "Validate and fill the visible contact form for the user to review and submit manually; never sends it.",
    inputSchema: contactToolSchema,
    annotations: { readOnlyHint: false },
    execute: (input: unknown) => {
      if (!input || typeof input !== "object" || Array.isArray(input)) {
        return { ok: false, error: { code: "invalid_input", message: "Expected contact fields" } };
      }
      const fields = input as Record<string, unknown>;
      if (typeof fields.name !== "string" || typeof fields.email !== "string" || typeof fields.message !== "string" ||
          fields.name.length > CONTACT_LIMITS.name || fields.email.length > CONTACT_LIMITS.email || fields.message.length > CONTACT_LIMITS.message) {
        return { ok: false, error: { code: "invalid_input", message: "Invalid contact field length or type" } };
      }
      const values = { name: fields.name, email: fields.email, message: fields.message };
      const found = validate(values, t);
      if (Object.keys(found).length > 0) {
        setErrors(found);
        return { ok: false, error: { code: "validation_failed", fields: found } };
      }
      const form = formRef.current;
      if (!form || status === "loading") return { ok: false, error: { code: "unavailable", message: "Contact form is not ready" } };
      for (const field of ["name", "email", "message"] as const) {
        const control = form.elements.namedItem(field);
        if (!(control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement)) {
          return { ok: false, error: { code: "unavailable", message: "Contact field is missing" } };
        }
        control.value = values[field];
        control.dispatchEvent(new Event("input", { bubbles: true }));
      }
      setErrors({});
      form.querySelector<HTMLElement>('[name="message"]')?.focus();
      return { ok: true, data: { prepared: true, sent: false, requiresHumanSubmit: true } };
    },
  });
  return null;
}

export function ContactForm({ messages, idPrefix = "contact", webmcp = false }: { messages: ContactMessages; idPrefix?: string; webmcp?: boolean }) {
  const t = (key: keyof ContactMessages) => messages[key];
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<FormStatus>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    const values = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      message: String(formData.get("message") ?? ""),
    };

    const found = validate(values, t);
    setErrors(found);
    const firstInvalid = (Object.keys(found) as Field[])[0];
    if (firstInvalid) {
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setStatus("loading");
    setErrorMsg("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          locale: document.documentElement.lang,
          page: window.location.pathname,
          // Honeypot: la ruta no envía nada si viene marcado
          botcheck: formData.get("botcheck"),
        }),
      });

      if (res.ok) {
        setStatus("success");
        // GA4 key event for a delivered message. The GTM Google tag processes gtag() commands; the
        // enhanced-measurement form_submit also fires on failed sends. Honeypot hits get a fake 200.
        if (!formData.get("botcheck")) window.gtag?.("event", "generate_lead", { form_name: "contact" });
        form.reset();
      } else {
        setStatus("error");
        setErrorMsg(t("errorDefault"));
      }
    } catch {
      setStatus("error");
      setErrorMsg(t("errorNetwork"));
    }
  };

  const isLoading = status === "loading";

  const fieldProps = (field: Field) => ({
    id: `${idPrefix}-${field}`,
    name: field,
    disabled: isLoading,
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${idPrefix}-${field}-error` : undefined,
    onInput: () => errors[field] && setErrors((prev) => ({ ...prev, [field]: undefined })),
  });

  return (
    <>
      {webmcp && <PrepareContactTool formRef={formRef} status={status} setErrors={setErrors} t={t} />}
      {/* data-clarity-mask: Microsoft Clarity never records what is typed here (the privacy policy promises it) */}
      <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate data-clarity-mask="true">
        <input type="checkbox" name="botcheck" className={styles.honeypot} tabIndex={-1} aria-hidden="true" />
  
        <div className={styles.group}>
          <label htmlFor={`${idPrefix}-name`} className={styles.label}>
            {t("name")}
          </label>
          <input {...fieldProps("name")} type="text" className={styles.input} autoComplete="name" maxLength={CONTACT_LIMITS.name} required />
          {errors.name && (
            <p id={`${idPrefix}-name-error`} className={styles.fieldError}>
              {errors.name}
            </p>
          )}
        </div>
  
        <div className={styles.group}>
          <label htmlFor={`${idPrefix}-email`} className={styles.label}>
            {t("email")}
          </label>
          <input {...fieldProps("email")} type="email" className={styles.input} autoComplete="email" maxLength={CONTACT_LIMITS.email} required />
          {errors.email && (
            <p id={`${idPrefix}-email-error`} className={styles.fieldError}>
              {errors.email}
            </p>
          )}
        </div>
  
        <div className={styles.group}>
          <label htmlFor={`${idPrefix}-message`} className={styles.label}>
            {t("message")}
          </label>
          <textarea {...fieldProps("message")} className={styles.textarea} rows={6} maxLength={CONTACT_LIMITS.message} required />
          {errors.message && (
            <p id={`${idPrefix}-message-error`} className={styles.fieldError}>
              {errors.message}
            </p>
          )}
        </div>
  
        <div aria-live="polite" aria-atomic="true">
          {status === "success" && <p className={styles.success}>{t("success")}</p>}
          {status === "error" && <p className={styles.error}>{errorMsg}</p>}
        </div>
  
        <button type="submit" className="btn btn-primary" disabled={isLoading} aria-busy={isLoading}>
          {isLoading ? t("sending") : t("send")}
        </button>
      </form>
    </>
  );
}

export default function ContactSection({ messages }: { messages: ContactMessages }) {
  const t = (key: keyof ContactMessages) => messages[key];

  return (
    <section id="contacto" className={styles.section} aria-labelledby="contacto-title">
      <div className={`shell ${styles.grid}`}>
        <div>
          <SectionHeader id="contacto-title" title={t("title")} />
          <p className={styles.intro}>{t("intro")}</p>
          <dl className={styles.channels}>
            {contactItems.map((item) => (
              <div key={item.label} className={styles.channel}>
                <dt>{item.label}</dt>
                <dd>
                  <a
                    href={item.href}
                    {...(item.href.startsWith("mailto") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                  >
                    {item.value}
                  </a>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <ContactForm messages={messages} webmcp />
      </div>
    </section>
  );
}
