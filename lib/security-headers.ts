import type { NextRequest, NextResponse } from "next/server";

const securityHeaders = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(self), microphone=(self), geolocation=(), interest-cohort=()",
  "X-DNS-Prefetch-Control": "off",
  // Only the safe parts of a content policy: no plug-ins, no changed base address, and forms only go to this site.
  // Rules for scripts would need a bigger change and tests, see PROGRESS.md.
  "Content-Security-Policy": "object-src 'none'; base-uri 'self'; form-action 'self'",
};

export function applySecurityHeaders(request: NextRequest, response: NextResponse) {
  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  // Browsers then only open the site with https for the next year. Never on the own computer, where there is no https.
  if (process.env.NODE_ENV === "production") response.headers.set("Strict-Transport-Security", "max-age=31536000");

  // The voice clips of phrases and the pictures of videos say themselves how long a phone may keep them.
  const path = request.nextUrl.pathname;
  if (path.startsWith("/api/") && path !== "/api/voice/clip" && !/^\/api\/(?:teaching|welcome)-video\/[^/]+\/thumb$/.test(path)) {
    response.headers.set("Cache-Control", "no-store");
  }

  return response;
}
