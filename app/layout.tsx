import type { Metadata, Viewport } from "next";
import { getSiteUrl, SHARE_IMAGE } from "@/lib/site";
import { LabelProvider } from "@/components/LabelProvider";
import { getLabelOverrides } from "@/lib/label-overrides";
import { ReportHost } from "@/components/ReportPopup";
import { StepMemory } from "@/components/StepMemory";
import { Toaster } from "@/components/Toaster";
import { VisitCounter } from "@/components/VisitCounter";
import "./globals.css";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Pinyin Talk",
    template: "%s | Pinyin Talk",
  },
  description: "Learn Mandarin by voice with pinyin, tones, and a patient AI partner for spoken practice and memory review.",
  applicationName: "Pinyin Talk",
  manifest: "/manifest.webmanifest",
  // app/favicon.ico is added by Next.js itself. These are the sharp icon and the iPhone home screen icon.
  icons: {
    icon: [{ url: "/icons/icon-b-pin.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  // No "canonical" here: every page without its own would then tell Google that it is the first page.
  openGraph: {
    title: "Pinyin Talk",
    description: "Learn Mandarin by voice with pinyin, tones, and a patient AI partner for spoken practice and memory review.",
    url: siteUrl,
    siteName: "Pinyin Talk",
    type: "website",
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pinyin Talk",
    description: "Learn Mandarin by voice with pinyin, tones, and a patient AI partner for spoken practice and memory review.",
    images: [SHARE_IMAGE],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#17212B",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem("pinyin-talk-theme");var t=s==="dark"||s==="light"?s:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t}catch(e){}})()`,
          }}
        />
      </head>
      <body className="min-h-full"><LabelProvider overrides={await getLabelOverrides()}>{children}<Toaster /><ReportHost /><StepMemory /></LabelProvider><VisitCounter /></body>
    </html>
  );
}
