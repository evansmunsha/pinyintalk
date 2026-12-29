// Marks notifications as read, or clears them, from the browser, and tells the bell to count again.
export const NOTICES_READ_EVENT = "pinyin-talk-notices-read";

type Which = { id: string } | { all: true };

// "keepalive" lets the message reach the server even when the person is already moving to another page.
async function send(method: "POST" | "DELETE", which: Which): Promise<boolean> {
  try {
    const response = await fetch("/api/notifications", { method, keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(which) });
    if (!response.ok) return false;
    window.dispatchEvent(new Event(NOTICES_READ_EVENT));
    return true;
  } catch {
    // Without internet nothing changes.
    return false;
  }
}

export const markRead = (which: Which) => send("POST", which);
export const clearNotices = (which: Which) => send("DELETE", which);
