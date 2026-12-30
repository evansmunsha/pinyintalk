import { forgetGameWords } from "@/lib/word-game-copy";
import { clearBrowserDrafts } from "@/lib/useBrowserDraft";

// Throws away the drafts of forms, the words of the word game and the pages this phone kept for times without internet. Call it when a person signs out.
// Afterwards the service worker (public/sw.js) fetches the offline page and the icon again.
// A problem here never stops the sign out.
export async function clearOfflineCopies(): Promise<void> {
  clearBrowserDrafts();
  forgetGameWords();
  try {
    if (!("caches" in window)) return;
    const names = await caches.keys();
    await Promise.all(names.map((name) => caches.delete(name)));
    navigator.serviceWorker?.controller?.postMessage("refill");
  } catch (error) {
    console.error("[offline] could not clear the saved pages:", error);
  }
}
