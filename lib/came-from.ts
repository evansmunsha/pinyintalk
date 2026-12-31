// Remembers, in this browser tab only, which pages of the app were opened and in which order.
// The browser keeps its own history but does not tell a page what is in it. A person who opened a page from an email
// has no earlier page of ours, and "back" would then leave the app.

const KEY = "pt-steps";

type Step = { path: string };

function read(): Step[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? (saved as Step[]) : [];
  } catch {
    return [];
  }
}

function write(steps: Step[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(steps.slice(-50)));
  } catch {
    // A private window can refuse this. Back then uses the fixed page.
  }
}

let goingBack = false;
// True for the first page after the app was opened from outside: an email, another website or a phone alert.
let arrived = false;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => { goingBack = true; setTimeout(() => { goingBack = false; }, 3000); });
  const visit = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  arrived = visit?.type === "navigate" && !document.referrer.startsWith(window.location.origin);
}

// Called by components/StepMemory.tsx each time another page opens.
export function rememberStep(path: string) {
  const steps = arrived ? [] : read();
  arrived = false;
  const last = steps.at(-1)?.path;
  if (last === path) {
    goingBack = false;
    return;
  }
  // The Back button of the phone or of the page: the last step is gone.
  if (goingBack && steps.length > 1 && steps.at(-2)?.path === path) steps.pop();
  else steps.push({ path });
  goingBack = false;
  write(steps);
}

/** The page of this app that was open before this one, or null. */
export const stepBefore = (): string | null => read().at(-2)?.path ?? null;

/** True when there is an earlier page of this app to go back to. */
export function cameFromInside(): boolean {
  return read().length > 1 && window.history.length > 1;
}
