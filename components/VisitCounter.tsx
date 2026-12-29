"use client";

import { Analytics } from "@vercel/analytics/next";

// Counts visits for the owner of the app (Vercel, Analytics). No cookies, no names, no words of anybody.
// Only the plain page address is sent. Everything after "?" or "#" is cut off, because the link in a password email has a secret code there.
export function VisitCounter() {
  return <Analytics beforeSend={(event) => ({ ...event, url: event.url.split(/[?#]/)[0] })} />;
}
