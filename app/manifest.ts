import type { MetadataRoute } from "next";

// What a phone reads when somebody installs the app: name, colours and icons.
// All icons are made from public/icons/icon-b-pin.svg. The maskable one has space around the letters, so phones can cut the corners.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pinyin Talk",
    short_name: "Pinyin Talk",
    description: "Speak Mandarin with pinyin, tones, and a patient AI partner.",
    start_url: "/",
    display: "standalone",
    background_color: "#17212B",
    theme_color: "#17212B",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
