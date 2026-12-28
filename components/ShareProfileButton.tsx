"use client";

import { Share2 } from "lucide-react";
import { Bi } from "@/components/Bi";
import { showToast } from "@/lib/toast";

// Shares the link of a profile, or copies it when the browser cannot share.
export function ShareProfileButton({ userId, name }: { userId: string; name: string }) {
  async function share() {
    const url = `${window.location.origin}/people/${encodeURIComponent(userId)}`;
    try {
      if (navigator.share) return await navigator.share({ title: `${name} on Pinyin Talk`, url });
      await navigator.clipboard.writeText(url);
      showToast({ type: "success", py: "Liànjiē fùzhì le", en: "Link copied" });
    } catch (error) {
      // Closing the share window is not a problem to show.
      if (error instanceof DOMException && error.name === "AbortError") return;
      showToast({ type: "error", py: "Méi chénggōng", en: "The link could not be shared" });
    }
  }
  return (
    <button type="button" className="profile-rebuild__button" onClick={share}>
      <Share2 size={16} aria-hidden="true" />
      <Bi label={{ py: "Fēnxiǎng liànjiē", en: "Share link" }} reportable={false} />
    </button>
  );
}
