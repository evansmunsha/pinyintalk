"use client";

import { Bi } from "@/components/Bi";
import { replyAnchor, type Quote } from "@/lib/reply-quote";

// Scrolls to a reply and colours it for about one second. The colour starts when the reply is on the screen.
function showReply(id: string) {
  const target = document.getElementById(replyAnchor(id));
  if (!target) return;
  new IntersectionObserver((entries, watcher) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    watcher.disconnect();
    target.setAttribute("data-found", "");
    window.setTimeout(() => target.removeAttribute("data-found"), 1300);
  }).observe(target);
  target.focus({ preventScroll: true });
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
}

// The grey box above a reply: who is answered, and the first words of that message. The whole box is one button.
// The quote and its message are in the same list, so when a person sees the quote, the list is open already.
// "still" is for the popup where the reply is written. There the box is only for reading.
export function ReplyQuote({ quote, still = false }: { quote: Quote | "deleted"; still?: boolean }) {
  if (quote === "deleted") return <div className="reply-quote"><Bi label={{ py: "Xiāoxi yǐ shānchú", en: "Message deleted" }} reportable={false} /></div>;
  // Names and messages are the words of people, so they stay as they were typed.
  const words = (
    <>
      <span className="reply-quote-name"><span className="sr-only">Answer to </span>{quote.name}</span>
      <span className="reply-quote-text">{quote.text}</span>
    </>
  );
  if (still) return <div className="reply-quote">{words}</div>;
  return <button type="button" className="reply-quote" onClick={() => showReply(quote.id)}>{words}</button>;
}
