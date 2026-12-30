import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

// Tells search engines to read the public pages and stay out of the app.
export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/dashboard", "/learn", "/phrases", "/review", "/mei", "/history", "/community", "/people", "/me", "/onboarding", "/locked", "/forgot-password", "/reset-password", "/verify-email", "/test-ai", "/test-voice"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
