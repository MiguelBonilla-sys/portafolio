// Contact form rules, shared by the form and by POST /api/contact.
export const CONTACT_LIMITS = { name: 120, email: 254, message: 5000, minMessage: 10 };

// One plain address and nothing else: it becomes the Reply-To header and a mailto link, so characters like ? & = %
// that would add recipients or text to the owner's reply are not allowed
const EMAIL_RE = /^[A-Za-z0-9._+'-]+@(?:[\p{L}\p{N}-]+\.)+[\p{L}\p{N}-]{2,}$/u;

export type ContactValues = { name: string; email: string; message: string };
export type ContactError = "errName" | "errEmailEmpty" | "errEmailInvalid" | "errMessage";

export function contactErrors({ name, email, message }: ContactValues): Partial<Record<keyof ContactValues, ContactError>> {
  const errors: Partial<Record<keyof ContactValues, ContactError>> = {};
  if (!name.trim() || name.length > CONTACT_LIMITS.name) errors.name = "errName";
  if (!email.trim()) errors.email = "errEmailEmpty";
  else if (email.length > CONTACT_LIMITS.email || !EMAIL_RE.test(email.trim())) errors.email = "errEmailInvalid";
  if (message.trim().length < CONTACT_LIMITS.minMessage || message.length > CONTACT_LIMITS.message) errors.message = "errMessage";
  return errors;
}
