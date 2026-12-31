// The numbers of the live check, in one place. The check is a small question to the server (app/api/live/route.ts):
// "did anything change?". components/LiveUpdates.tsx asks it while the app is on the screen. Smaller numbers are faster but cost more.

/** Seconds between two checks while a private chat is open. */
export const CHAT_SECONDS = 5;
/** Seconds on the Messages list, the Community, the Plans pages, and Settings, where the Plans row is. */
export const BUSY_PAGE_SECONDS = 10;
/** Seconds on every other page. */
export const OTHER_PAGE_SECONDS = 20;
/** After this many minutes without a touch, a key or a mouse movement the check slows down. */
export const QUIET_AFTER_MINUTES = 3;
/** Seconds between two checks then. The next touch makes it fast again. */
export const QUIET_SECONDS = 60;
/** After a problem the wait gets two times longer each time, but never longer than this many seconds. */
export const LONGEST_WAIT_SECONDS = 300;
/** An answer slower than this many seconds counts as slow. The next wait is then two times longer. */
export const SLOW_SECONDS = 4;
/** An answer that takes longer than this many seconds is given up. */
export const GIVE_UP_SECONDS = 15;
/** Somebody who did not type for this many seconds has stopped typing. */
export const TYPING_PAUSE_SECONDS = 4;

/** What the small answer holds. The stamps are only compared, never read. */
export type LiveAnswer = {
  /** Changes when the admin changes a switch, the announcement, a label or a welcome video. */
  settings: string;
  /** Changes when something on the page this person looks at changes. */
  page: string;
  /** Unread lines in the bell. */
  unread: number;
  /** Unread private messages. */
  messages: number;
  /** False while plans are switched off. */
  plans: boolean;
};

export type LivePage = { kind: "chat"; otherId: string } | { kind: "messages" | "community" | "plans" | "history" | "me" | "other" };

const isIn = (path: string, folder: string) => path === folder || path.startsWith(`${folder}/`);
export const isPlansPage = (path: string) => isIn(path, "/plans");

// Which kind of page this is. The server and the browser both use it.
export function livePage(path: string): LivePage {
  const chat = /^\/community\/messages\/([^/]+)$/.exec(path);
  if (chat) return { kind: "chat", otherId: chat[1] };
  if (path === "/community/messages" || path === "/community/inbox") return { kind: "messages" };
  // The profiles and the teacher's own video page show the same posts and videos.
  if (["/community", "/people", "/me/settings/teaching"].some((folder) => isIn(path, folder))) return { kind: "community" };
  if (isPlansPage(path)) return { kind: "plans" };
  if (isIn(path, "/history")) return { kind: "history" };
  return { kind: isIn(path, "/me") ? "me" : "other" };
}

export function secondsFor(path: string): number {
  const { kind } = livePage(path);
  if (kind === "chat") return CHAT_SECONDS;
  return kind === "messages" || kind === "plans" || isIn(path, "/community") || path === "/me/settings" ? BUSY_PAGE_SECONDS : OTHER_PAGE_SECONDS;
}
