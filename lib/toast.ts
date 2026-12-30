import { openGate } from "@/lib/gate";

// Small confirmation messages. Any client component can call showToast;
// components/Toaster.tsx listens and draws the message.
export type ToastMessage = { type: "success" | "error"; py: string; en: string };

export const TOAST_EVENT = "pinyin-talk-toast";

export function showToast(message: ToastMessage) {
  // "Confirm your email first" is a popup with a button, not a short message.
  if (openGate(message.en)) return;
  window.dispatchEvent(new CustomEvent<ToastMessage>(TOAST_EVENT, { detail: message }));
}
