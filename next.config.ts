import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.public.blob.vercel-storage.com",
        pathname: "/profile-images/**",
      },
    ],
  },
  experimental: {
    // Vercel keeps files from the last build to be faster. On 29 December 2026 it kept an OLD app/globals.css,
    // so new pages were online without their styles. With this off, every build reads the style file again.
    turbopackFileSystemCacheForBuild: false,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
