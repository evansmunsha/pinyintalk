// Marks notifications as read from the browser, and tells the bell to count again.
export const NOTICES_READ_EVENT = "pinyin-talk-notices-read";

// "keepalive" lets the message reach the server even when the person is already moving to another page.
export async function markRead(what: { id: string } | { all: true }): Promise<boolean> {
  try {
    const response = await fetch("/api/notifications", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(what) });
    if (!response.ok) return false;
    window.dispatchEvent(new Event(NOTICES_READ_EVENT));
    return true;
  } catch {
    // Without internet the notification simply stays unread.
    return false;
  }
}
