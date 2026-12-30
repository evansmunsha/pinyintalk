// The small quote above a reply that answers another reply. Used for videos, posts and groups. No server code here.

/** The message that is answered: its id, the name of the writer, and its first words. */
export type Quote = { id: string; name: string; text: string };

// Every reply in a list has this id on the page, so a quote can find it.
export const replyAnchor = (id: string) => `reply-${id}`;

// The first words of a message on one line. The style file cuts them to the width of the box.
export const quoteWords = (text: string) => text.replace(/\s+/g, " ").trim().slice(0, 160);

// Finds the quote for one reply in the list it stands in. A reply is always older than its answers, so it is in the list,
// or it was deleted. Without a saved id (an old reply, or an answer to the first message) there is no quote.
export function findQuote(list: Quote[], replyToId: string | null | undefined): Quote | "deleted" | null {
  if (!replyToId) return null;
  const found = list.find((item) => item.id === replyToId);
  return found ? { ...found, text: quoteWords(found.text) } : "deleted";
}
