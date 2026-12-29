"use client";

// The browser side of phone alerts: ask for permission, and tell the server about this phone.

export type AlertSupport = "ok" | "iphone" | "none";

const isApplePhone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isInstalled = () => window.matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

// "iphone" means: an iPhone gives alerts only after the app is on the Home Screen.
export function alertSupport(): AlertSupport {
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return "ok";
  return isApplePhone() && !isInstalled() ? "iphone" : "none";
}

async function send(path: string, method: "POST" | "DELETE", body: object, signal?: AbortSignal): Promise<string | null> {
  const response = await fetch(path, { method, signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (response.ok) return null;
  return ((await response.json().catch(() => ({}))) as { error?: string }).error ?? "This did not work. Please try again.";
}

async function currentPhone(): Promise<PushSubscription | null> {
  if (alertSupport() !== "ok") return null;
  const worker = await navigator.serviceWorker.getRegistration();
  return (await worker?.pushManager.getSubscription()) ?? null;
}

function phoneDetails(phone: PushSubscription) {
  const { endpoint, keys } = phone.toJSON();
  return { endpoint, p256dh: keys?.p256dh, auth: keys?.auth };
}

// The browser wants the public key as numbers.
function keyBytes(key: string) {
  const text = atob(key.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(key.length / 4) * 4, "="));
  return Uint8Array.from(text, (letter) => letter.charCodeAt(0));
}

// True when alerts are on for this phone. It also tells the server again, in case it forgot this phone (for example after a new password).
export async function alertsAreOn(): Promise<boolean> {
  try {
    const phone = await currentPhone();
    if (!phone || Notification.permission !== "granted") return false;
    return (await send("/api/phone", "POST", phoneDetails(phone))) === null;
  } catch {
    return false;
  }
}

// Asks for permission and saves this phone. Call it only after a tap. It gives an error message, "denied", or null when all is fine.
export async function switchAlertsOn(publicKey: string): Promise<string | null> {
  try {
    if ((await Notification.requestPermission()) !== "granted") return "denied";
    await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
    const worker = await navigator.serviceWorker.ready;
    const options = { userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) };
    // An old registration with another key must go first.
    const phone = await worker.pushManager.subscribe(options).catch(async () => {
      await (await worker.pushManager.getSubscription())?.unsubscribe();
      return worker.pushManager.subscribe(options);
    });
    const problem = await send("/api/phone", "POST", phoneDetails(phone));
    if (problem) await phone.unsubscribe();
    return problem;
  } catch (error) {
    console.error("[phone alerts]", error);
    return "Phone alerts could not be switched on. Please try again.";
  }
}

// Switches alerts off for this phone.
export async function switchAlertsOff(): Promise<string | null> {
  try {
    const phone = await currentPhone();
    if (!phone) return null;
    const problem = await send("/api/phone", "DELETE", { endpoint: phone.endpoint });
    if (!problem) await phone.unsubscribe();
    return problem;
  } catch {
    return "Network problem. Please try again.";
  }
}

export async function sendTest(): Promise<string | null> {
  try {
    const phone = await currentPhone();
    return phone ? await send("/api/phone/test", "POST", { endpoint: phone.endpoint }) : "Switch phone alerts on first.";
  } catch {
    return "Network problem. Please try again.";
  }
}

// Sign out: this phone must not show alerts of this person any more. A slow or missing internet never stops the sign out.
export async function forgetPhone(): Promise<void> {
  const wait = new Promise<void>((resolve) => setTimeout(resolve, 2500));
  const forget = async () => {
    try {
      const phone = await currentPhone();
      if (!phone) return;
      // Both steps are tried. One of them is enough to stop the alerts.
      await Promise.allSettled([send("/api/phone", "DELETE", { endpoint: phone.endpoint }, AbortSignal.timeout(2000)), phone.unsubscribe()]);
    } catch {
      // The sign out goes on.
    }
  };
  await Promise.race([forget(), wait]);
}
