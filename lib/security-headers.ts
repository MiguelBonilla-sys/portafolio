// Security headers for every response. Kept out of next.config.ts so a test can read them.

// Next's hydration payload and the gtag bootstrap are inline scripts, so script-src needs 'unsafe-inline':
// a nonce would force every page to render per request and give up the static output.
// The directives that matter most here do not depend on that: no plugins, no framing by other
// sites, no <base> hijacking, and connections only to the hosts the site actually calls.
const DIRECTIVES: Record<string, string> = {
  "default-src": "'self'",
  "script-src": "'self' 'unsafe-inline' https://www.googletagmanager.com https://www.clarity.ms https://*.clarity.ms",
  "style-src": "'self' 'unsafe-inline'",
  // Microsoft Clarity's hosts come from learn.microsoft.com/clarity/setup-and-installation/clarity-csp
  // GA4 with Google Signals also hits google.com and the visitor's country domain (Colombia, where most visits come from)
  "img-src":
    "'self' data: blob: https://*.google-analytics.com https://www.googletagmanager.com https://*.g.doubleclick.net https://www.google.com https://www.google.com.co https://www.clarity.ms https://*.clarity.ms https://c.bing.com",
  "font-src": "'self'",
  "connect-src":
    "'self' https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://*.googletagmanager.com https://*.g.doubleclick.net https://www.google.com https://www.google.com.co https://www.clarity.ms https://*.clarity.ms https://c.bing.com",
  // The only frames the site opens: the click-to-load LinkedIn player (components/blog/LinkedInVideo.tsx)
  // and the YouTube player of a video page (components/video/VideoPlayer.tsx).
  "frame-src": "https://www.linkedin.com https://www.youtube-nocookie.com",
  "frame-ancestors": "'self'",
  "base-uri": "'self'",
  "form-action": "'self'",
  "object-src": "'none'",
};

// What the Vercel toolbar and comments load on preview deployments (vercel.com/docs/vercel-toolbar/managing-toolbar).
// Added only there: the production site never loads the toolbar.
const TOOLBAR: Record<string, string> = {
  "script-src": "https://vercel.live",
  "connect-src": "https://vercel.live wss://ws-us3.pusher.com",
  "img-src": "https://vercel.live https://vercel.com",
  "frame-src": "https://vercel.live",
  "style-src": "https://vercel.live",
  "font-src": "https://vercel.live https://assets.vercel.com",
};

function csp(preview: boolean): string {
  const merged = { ...DIRECTIVES };
  if (preview) for (const [name, sources] of Object.entries(TOOLBAR)) merged[name] = [merged[name] ?? "'self'", sources].join(" ");
  return Object.entries(merged)
    .map(([name, sources]) => `${name} ${sources}`)
    .join("; ");
}

/**
 * The CSP is production-only: `next dev` evaluates code at runtime (react-refresh) and would break under it.
 * `preview` (a Vercel preview deployment) adds the toolbar's hosts to it.
 */
export function securityHeaders(production: boolean, preview = false): { key: string; value: string }[] {
  const headers = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
  ];
  if (production) headers.push({ key: "Content-Security-Policy", value: csp(preview) });
  return headers;
}
