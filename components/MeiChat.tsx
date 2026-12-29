"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Play } from "lucide-react";
import { addPhraseAction } from "@/app/actions/phrases";
import { Bi, ErrorBox } from "@/components/Bi";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { ToneTextInput } from "@/components/ToneTextInput";
import type { TurnDTO } from "@/components/Thread";
import { useMeiVoice, type Part } from "@/lib/useMeiVoice";
import type { MeiReply } from "@/lib/types";
import { T, messagesLeft } from "@/lib/ui-text";
import { orNetworkError } from "@/lib/safe-action";

type Msg = { role: "user" | "model"; text: string; reply?: MeiReply; turnId?: string; added?: boolean; help?: boolean };
type MeiResponse = { reply: MeiReply; remaining: number; conversationId: string; turnId: string };

function messagesFromTurns(turns: TurnDTO[]): Msg[] {
  return turns.flatMap((turn) => [
    { role: "user" as const, text: turn.heardPinyin },
    {
      role: "model" as const,
      text: turn.replyPinyin,
      reply: {
        pinyin: turn.replyPinyin,
        english: turn.replyEnglish,
        note: "Read the pinyin aloud; the English line explains Mei's Mandarin reply.",
      },
      turnId: turn.id,
    },
  ]);
}

function partsFor(reply: MeiReply, englishAfter: boolean, turnId?: string): Part[] {
  const parts: Part[] = [{ text: reply.pinyin, lang: "zh", speechText: reply.speech, turnId }];
  if (englishAfter) parts.push({ text: reply.english, lang: "en", turnId });
  return parts;
}

export function MeiChat({
  initialTurns,
  initialConversationId,
  remainingStart,
  englishAfter = true,
}: {
  initialTurns: TurnDTO[];
  initialConversationId: string | null;
  remainingStart: number;
  englishAfter?: boolean;
}) {
  const [msgs, setMsgs] = useState<Msg[]>(() => messagesFromTurns(initialTurns));
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState(remainingStart);
  const voice = useMeiVoice();
  const endRef = useRef<HTMLDivElement>(null);

  async function send(text: string) {
    if (!text.trim() || loading) return;
    const next: Msg[] = [...msgs, { role: "user", text }];
    setMsgs(next);
    setInput("");
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/mei", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next.slice(-10).map((m) => ({ role: m.role, text: m.reply ? `${m.reply.pinyin}\n${m.reply.english}` : m.text })),
          ...(conversationId ? { conversationId } : {}),
        }),
      });
      const data = (await res.json()) as MeiResponse & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        // Give the typed words back so nothing is lost.
        setMsgs(msgs);
        setInput(text);
        if (typeof data.remaining === "number") setRemaining(data.remaining);
      } else {
        setConversationId(data.conversationId);
        window.history.replaceState(null, "", `/mei?mode=type&c=${encodeURIComponent(data.conversationId)}`);
        setMsgs([...next, { role: "model", text: data.reply.pinyin, reply: data.reply, turnId: data.turnId }]);
        setRemaining(data.remaining);
        voice.play(partsFor(data.reply, englishAfter, data.turnId));
      }
    } catch {
      setError("Network problem. Please try again.");
      setMsgs(msgs);
      setInput(text);
    } finally {
      setLoading(false);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    }
  }

  // Empties the page for a new chat. The old one stays in History.
  function startNew() {
    voice.stop();
    setMsgs([]);
    setConversationId(null);
    setError("");
  }

  // Saves the phrase Mei suggested.
  async function addNew(i: number) {
    const np = msgs[i].reply?.newPhrase;
    if (!np) return;
    const res = await orNetworkError(addPhraseAction({ pinyin: np.pinyin, meaning: np.meaning, speechText: np.speech }));
    if (!res.ok && !res.error.includes("already")) return setError(res.error);
    setMsgs((m) => m.map((x, j) => (j === i ? { ...x, added: true } : x)));
  }

  return (
    <div className="flex min-h-[calc(100dvh-9rem)] flex-col md:min-h-[calc(100dvh-4rem)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-sm text-stone-500"><Bi label={messagesLeft(remaining)} align="start" /></p>
        <Link href="/mei?mode=type" onClick={startNew} className="flex min-h-11 items-center border border-stone-300 bg-white px-4 text-sm text-stone-800" style={{ borderRadius: "8px" }}>
          <Bi label={{ py: "Xīn duìhuà", en: "New chat" }} />
        </Link>
      </div>
      <div className="flex-1 space-y-3">
        {!msgs.length && (
          <div className="bg-white p-4 text-lg text-stone-700" style={{ borderRadius: "8px" }}>
            <Bi label={T.chatIntro} align="start" />
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => send("nǐ hǎo")} className="min-h-11 border border-stone-300 px-4" style={{ borderRadius: "8px" }}>
                <Bi label={{ py: "nǐ hǎo", en: "hello" }} />
              </button>
              <button onClick={() => send("how do I say goodbye?")} className="min-h-11 border border-stone-300 px-4" style={{ borderRadius: "8px" }}>
                <Bi label={T.howSayGoodbye} />
              </button>
            </div>
          </div>
        )}
        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="ml-auto max-w-[85%] wrap-break-word bg-teal-100 px-4 py-3 text-lg text-stone-900" style={{ borderRadius: "8px" }}><PinyinText text={m.text} reportable /></div>
          ) : (
            <div key={i} className="max-w-[90%] space-y-2 bg-white p-4 shadow-sm" style={{ borderRadius: "8px" }}>
              <p className="wrap-break-word text-2xl font-semibold">
                <Pinyin
                  text={m.reply?.pinyin ?? ""}
                  reportText={[
                    m.reply?.pinyin,
                    m.reply?.english,
                    m.reply?.note,
                  ].filter(Boolean).join("\n")}
                />
              </p>
              <p className="text-sm text-stone-600"><PinyinText text={m.reply?.english ?? ""} /></p>
              {m.reply && (
                <p id={`mei-help-${i}`} hidden={!m.help} className="bg-amber-50 p-2 text-sm text-amber-900" role="status" style={{ borderRadius: "8px" }}>
                  <PinyinText text={m.reply.note || "Read the pinyin aloud; the English line explains Mei's Mandarin reply."} />
                </p>
              )}
              {m.reply?.newPhrase && (
                <div className="bg-teal-50 p-2" style={{ borderRadius: "8px" }}>
                  <p className="text-sm text-teal-800"><Bi label={T.newPhrase} align="start" /></p>
                  <p className="text-lg font-semibold">
                    <Pinyin
                      text={m.reply.newPhrase.pinyin}
                      reportText={`${m.reply.newPhrase.pinyin}\n${m.reply.newPhrase.meaning}`}
                    />
                  </p>
                  <p className="text-sm text-stone-600"><PinyinText text={m.reply.newPhrase.meaning} /></p>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <button onClick={() => m.reply && voice.play(partsFor(m.reply, englishAfter, m.turnId))} className="flex min-h-11 items-center gap-2 border border-stone-300 px-4" style={{ borderRadius: "8px" }}>
                  <Play size={16} aria-hidden="true" /> <Bi label={T.play} className="inline-flex" />
                </button>
                {m.reply?.newPhrase && (
                  <button disabled={m.added} onClick={() => addNew(i)} className="min-h-11 border border-teal-300 px-4 text-teal-800 disabled:opacity-60" style={{ borderRadius: "8px" }}>
                    <Bi label={m.added ? T.added : T.addToPhrases} />
                  </button>
                )}
                <button
                  type="button"
                  aria-expanded={!!m.help}
                  aria-controls={`mei-help-${i}`}
                  onClick={() => setMsgs((x) => x.map((y, j) => (j === i ? { ...y, help: !y.help } : y)))}
                  className="min-h-11 border border-stone-300 px-4"
                  style={{ borderRadius: "8px" }}
                >
                  <Bi label={m.help ? { py: "Yǐncáng yīngwén bāngzhù", en: "Hide English help" } : T.helpEnglish} />
                </button>
              </div>
            </div>
          )
        )}
        {loading && (
          <div className="flex w-fit items-center gap-2 bg-white px-4 py-3 shadow-sm" role="status" style={{ borderRadius: "8px" }}>
            <Bi label={T.thinking} align="start" />
            <span className="flex gap-1" aria-hidden>
              {[0, 150, 300].map((d) => (
                <span key={d} className="h-2.5 w-2.5 animate-bounce rounded-full bg-teal-600" style={{ animationDelay: `${d}ms` }} />
              ))}
            </span>
          </div>
        )}
        <ErrorBox message={error} />
        <div ref={endRef} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="sticky bottom-16 mt-3 flex flex-col gap-2 bg-stone-50 py-2 md:bottom-0">
        <div className="flex items-start gap-2">
          <ToneTextInput
            value={input}
            onChange={setInput}
            wrapperClassName="min-w-0 flex-1"
            inputProps={{
              maxLength: 500,
              placeholder: "Pinyin or English…",
              "aria-label": "Message Mei",
              className: "min-h-12 w-full min-w-0 border border-stone-300 bg-white px-3 text-lg",
              style: { borderRadius: "8px" },
            }}
          />
          <button disabled={loading || remaining <= 0} className="min-h-12 self-start bg-teal-600 px-5 text-white disabled:opacity-60" style={{ borderRadius: "8px" }}><Bi label={T.send} /></button>
        </div>
      </form>
    </div>
  );
}
