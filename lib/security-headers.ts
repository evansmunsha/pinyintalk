import type { NextRequest, NextResponse } from "next/server";

const securityHeaders = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(self), microphone=(self), geolocation=(), interest-cohort=()",
  "X-DNS-Prefetch-Control": "off",
};

export function applySecurityHeaders(request: NextRequest, response: NextResponse) {
  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  // The voice clips of phrases and the pictures of teaching videos say themselves how long a phone may keep them.
  const path = request.nextUrl.pathname;
  if (path.startsWith("/api/") && path !== "/api/voice/clip" && !/^\/api\/teaching-video\/[^/]+\/thumb$/.test(path)) {
    response.headers.set("Cache-Control", "no-store");
  }

  return response;
}
