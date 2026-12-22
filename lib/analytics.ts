/** Event name for a clicked link worth counting, or null. */
export function linkEvent(href: string): "cv_download" | "email_click" | "linkedin_click" | null {
  if (href.startsWith("mailto:")) return "email_click";
  if (/^\/cv\/[^?]+\.pdf/.test(href)) return "cv_download";
  if (/^https:\/\/(www\.)?linkedin\.com\//.test(href)) return "linkedin_click";
  return null;
}
