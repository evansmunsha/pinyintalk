"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Bi } from "@/components/Bi";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function canOfferInstall() {
  if (typeof window === "undefined") return false;
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  return !isStandalone && (isIOS || "beforeinstallprompt" in window);
}

// The install button in the top bar. On an iPhone it explains the two steps instead.
export function PwaInstallButton() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [canInstall, setCanInstall] = useState(canOfferInstall);
  const [showIosInstructions, setShowIosInstructions] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => undefined);

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
      setCanInstall(true);
    };

    const handleAppInstalled = () => setCanInstall(false);

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  if (!canInstall) return null;

  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  async function handleInstall() {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
      setCanInstall(false);
      return;
    }
    if (isIOS) {
      setShowIosInstructions((v) => !v);
      return;
    }
    setCanInstall(false);
  }

  return (
    <div className="relative flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={handleInstall}
        aria-label="Install app"
        className="flex h-11 w-11 items-center justify-center border border-[var(--line)] bg-[var(--card)]"
        style={{ borderRadius: "8px" }}
      >
        <Download size={16} aria-hidden="true" />
      </button>
      {showIosInstructions && (
        <div className="absolute right-0 top-12 z-30 w-64 max-w-[80vw] border border-[var(--line)] bg-[var(--card)] p-3 text-small shadow-sm" style={{ borderRadius: "8px" }}>
          <Bi label={{ py: "Shǐyòng fēnxiǎng, ránhòu xuǎnzé jiā dào zhǔyèmiàn", en: "Use Share, then Add to Home Screen" }} align="start" />
        </div>
      )}
    </div>
  );
}
