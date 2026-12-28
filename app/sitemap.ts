import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

// The public pages search engines should know about. Pages inside the app are never listed.
const PAGES = ["/", "/about", "/tone-guide", "/signup", "/signin", "/legal/terms", "/legal/privacy", "/legal/community-rules", "/legal/cookies"];

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  return PAGES.map((page) => ({ url: `${siteUrl}${page}`, changeFrequency: page === "/" ? "weekly" : "monthly", priority: page === "/" ? 1 : 0.6 }));
}
