// The public address of the app, from the NEXT_PUBLIC_SITE_URL setting.
// Every page tag, sitemap line and email link uses it. No address is written in the code.
export function getSiteUrl() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (siteUrl) return siteUrl.replace(/\/$/, "");
  if (process.env.NODE_ENV === "production") {
    console.error("[settings] NEXT_PUBLIC_SITE_URL is missing. Links, emails and search pages need it. Add it on Vercel and deploy again.");
    // Vercel knows its own address, so shared links still work. Emails refuse to send (see lib/email.ts).
    const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
    if (vercelUrl) return `https://${vercelUrl}`;
  }
  return "http://localhost:3000";
}
