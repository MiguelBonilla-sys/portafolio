"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ContactForm, type ContactMessages } from "@/components/sections/ContactSection";
import { Link } from "@/i18n/navigation";
import styles from "./ContactButton.module.css";

// Opens the contact form over the page. Without JavaScript it stays a link to the form on the home page.
export default function ContactButton({ messages, label }: { messages: ContactMessages; label: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  // The form is rendered on first use and kept, so closing the popup does not lose what was typed
  const [used, setUsed] = useState(false);

  return (
    <>
      <Link
        href={{ pathname: "/", hash: "contacto" }}
        className="btn btn-primary"
        aria-haspopup="dialog"
        onClick={(e) => {
          // Cmd/Ctrl/Shift click keeps opening the link in a new tab or window
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          flushSync(() => setUsed(true));
          dialog.current?.showModal();
        }}
      >
        {label}
      </Link>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={`${id}-title`}>
        {used && (
          <>
            <div className={styles.head}>
              {/* Not a heading: it must not enter the article outline */}
              <p id={`${id}-title`} className={styles.title}>
                {messages.title}
              </p>
              <button type="button" className={styles.close} onClick={() => dialog.current?.close()}>
                {messages.close}
              </button>
            </div>
            <ContactForm messages={messages} idPrefix={id} />
          </>
        )}
      </dialog>
    </>
  );
}
