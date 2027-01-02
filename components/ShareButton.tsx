"use client";

import { Share2 } from "lucide-react";
import { Bi } from "@/components/Bi";
import { showToast } from "@/lib/toast";
import type { Label } from "@/lib/ui-text";

const SHARE_LINK: Label = { py: "Fēnxiǎng liànjiē", en: "Share link" };

// Shares the link of a page of the app, or copies it when the browser cannot share.
export function ShareButton({ path, title, label = SHARE_LINK, className = "button" }: { path: string; title: string; label?: Label; className?: string }) {
  async function share() {
    const url = `${window.location.origin}${path}`;
    try {
      if (navigator.share) return await navigator.share({ title, url });
      await navigator.clipboard.writeText(url);
      showToast({ type: "success", py: "Liànjiē fùzhì le", en: "Link copied" });
    } catch (error) {
      // Closing the share window is not a problem to show.
      if (error instanceof DOMException && error.name === "AbortError") return;
      showToast({ type: "error", py: "Méi chénggōng", en: "The link could not be shared" });
    }
  }
  return (
    <button type="button" className={className} onClick={share}>
      <Share2 size={16} aria-hidden="true" />
      <Bi label={label} reportable={false} />
    </button>
  );
}
