import Link from "next/link";
import { Bi } from "@/components/Bi";

const KEY = "said-saved";

// True only the first time in one visit (one browser tab). Called after the first message is really saved.
export function firstSaveOfVisit(): boolean {
  try {
    if (window.sessionStorage.getItem(KEY)) return false;
    window.sessionStorage.setItem(KEY, "1");
    return true;
  } catch {
    return false;
  }
}

// One quiet line in Talk and Type: nothing gets lost when the person leaves.
export function SavedInHistory() {
  return (
    <Link href="/history" className="say-small say-saved">
      <Bi label={{ py: "Duìhuà yǐ bǎocún zài Lìshǐ. Nǐ yǐhòu kěyǐ jìxù", en: "Your conversation is saved in History. You can continue it later." }} reportable={false} />
    </Link>
  );
}
