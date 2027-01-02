"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LoaderCircle, Play } from "lucide-react";
import { addPhraseAction } from "@/app/actions/phrases";
import { Bi, ErrorBox } from "@/components/Bi";
import { ChatHead } from "@/components/ChatHead";
import { FollowLine, FollowWords } from "@/components/FollowWords";
import { useMadeHere } from "@/components/KeepChat";
import { MeiName, MeiThinking } from "@/components/MeiThinking";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { firstSaveOfVisit, SavedInHistory } from "@/components/SavedInHistory";
import { ToneTextInput } from "@/components/ToneTextInput";
import { SeePlans } from "@/components/SeePlans";
import { VoiceProblem } from "@/components/VoiceProblem";
import { VoiceWave } from "@/components/VoiceWave";
import type { TurnDTO } from "@/components/Thread";
import { prepareVoice, useMeiVoice } from "@/lib/useMeiVoice";
import { meiParts } from "@/lib/voice-parts";
import type { MeiReply } from "@/lib/types";
import { T } from "@/lib/ui-text";
import { useChatScroll } from "@/lib/useChatScroll";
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

export function MeiChat({
  head,
  initialTurns,
  initialConversationId,
  remainingStart,
  seePlans = false,
  englishAfter = true,
}: {
  /** The title and the tabs. They share one slim row with New conversation. */
  head: ReactNode;
  initialTurns: TurnDTO[];
  initialConversationId: string | null;
  remainingStart: number;
  /** At the daily limit, also show the link "See plans". False while plans are off. */
  seePlans?: boolean;
  englishAfter?: boolean;
}) {
  const [msgs, setMsgs] = useState<Msg[]>(() => messagesFromTurns(initialTurns));
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState(remainingStart);
  // "Saved in History", once in a visit.
  const [tellSaved, setTellSaved] = useState(false);
  const madeHere = useMadeHere();
  const voice = useMeiVoice();
  // The message whose voice plays now. It shows the wave.
  const [heard, setHeard] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useChatScroll(listRef, msgs.filter((m) => m.role === "model").length, `${msgs.length}|${loading}|${error}`);

  // The last answer loads quietly, so "Play" works at once when an old chat opens.
  const last = msgs.at(-1)?.reply;
  useEffect(() => { if (last) prepareVoice([{ text: last.pinyin, lang: "zh", speechText: last.speech }]); }, [last]);

  function speak(reply: MeiReply, turnId: string | undefined, index: number) {
    setHeard(index);
    void voice.play(meiParts(reply, englishAfter, turnId, `mei:${index}`));
  }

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
        if (!conversationId) madeHere(data.conversationId);
        setConversationId(data.conversationId);
        if (firstSaveOfVisit()) setTellSaved(true);
        window.history.replaceState(null, "", `/mei?mode=type&c=${encodeURIComponent(data.conversationId)}`);
        setMsgs([...next, { role: "model", text: data.reply.pinyin, reply: data.reply, turnId: data.turnId }]);
        setRemaining(data.remaining);
        speak(data.reply, data.turnId, next.length);
      }
    } catch {
      setError("Network problem. Please try again.");
      setMsgs(msgs);
      setInput(text);
    } finally {
      setLoading(false);
    }
  }

  // Empties the page for a new chat. The old one stays in History.
  function startNew() {
    voice.stop();
    madeHere(null);
    setMsgs([]);
    setInput("");
    setConversationId(null);
    setTellSaved(false);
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
    <div className="chat-body">
      <ChatHead remaining={remaining} newHref="/mei?mode=type" onNew={startNew}>{head}</ChatHead>

      <div ref={listRef} className="chat-list thin-scroll">
        {!msgs.length && (
          <div className="chat-empty">
            <Bi label={T.chatIntro} />
            <div className="form-actions justify-center">
              <button type="button" onClick={() => send("nǐ hǎo")} className="button"><Bi label={{ py: "nǐ hǎo", en: "hello" }} reportable={false} /></button>
              <button type="button" onClick={() => send("how do I say goodbye?")} className="button"><Bi label={T.howSayGoodbye} reportable={false} /></button>
            </div>
          </div>
        )}
        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="chat-bubble chat-bubble--mine"><p><PinyinText text={m.text} reportable /></p></div>
          ) : (
            <div key={i} className="chat-bubble" data-mei="">
              <MeiName />
              <p>
                <FollowWords id={`mei:${i}`}><Pinyin text={m.reply?.pinyin ?? ""} reportText={[m.reply?.pinyin, m.reply?.english, m.reply?.note].filter(Boolean).join("\n")} words /></FollowWords>
              </p>
              <p className="chat-bubble-english"><FollowLine id={`mei:${i}`}><PinyinText text={m.reply?.english ?? ""} /></FollowLine></p>
              {m.reply && (
                <p id={`mei-help-${i}`} hidden={!m.help} className="app-quote" role="status">
                  <PinyinText text={m.reply.note || "Read the pinyin aloud; the English line explains Mei's Mandarin reply."} />
                </p>
              )}
              {m.reply?.newPhrase && (
                <div className="app-quote">
                  <Bi label={T.newPhrase} align="start" />
                  <p><Pinyin text={m.reply.newPhrase.pinyin} reportText={`${m.reply.newPhrase.pinyin}\n${m.reply.newPhrase.meaning}`} /></p>
                  <p className="chat-bubble-english"><PinyinText text={m.reply.newPhrase.meaning} /></p>
                </div>
              )}
              {/* The newest answer keeps a free line for the wave, so it does not move when the voice starts. */}
              {(i === msgs.length - 1 || heard === i) && <div className="chat-wave-place">{voice.speaking && heard === i && <VoiceWave voice={voice} />}</div>}
              <div className="form-actions">
                <button type="button" onClick={() => m.reply && speak(m.reply, m.turnId, i)} aria-busy={voice.loading && heard === i} className="button">{voice.loading && heard === i ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}<Bi label={T.play} reportable={false} /></button>
                {m.reply?.newPhrase && (
                  <button type="button" disabled={m.added} onClick={() => addNew(i)} className="button"><Bi label={m.added ? T.added : T.addToPhrases} reportable={false} /></button>
                )}
                <button type="button" aria-expanded={!!m.help} aria-controls={`mei-help-${i}`} onClick={() => setMsgs((x) => x.map((y, j) => (j === i ? { ...y, help: !y.help } : y)))} className="button">
                  <Bi label={m.help ? { py: "Yǐncáng yīngwén bāngzhù", en: "Hide English help" } : T.helpEnglish} reportable={false} />
                </button>
              </div>
            </div>
          )
        )}
        {loading && <MeiThinking />}
        {tellSaved && <SavedInHistory />}
        <ErrorBox message={error} />
        <VoiceProblem voice={voice} talking />
      </div>

      {/* The bar at the bottom. It is always visible. */}
      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="chat-bar">
        <div className="flex items-start gap-2">
          <ToneTextInput
            value={input}
            onChange={setInput}
            wrapperClassName="min-w-0 flex-1"
            inputProps={{ maxLength: 500, placeholder: "Pīnyīn huò Yīngwén — Pinyin or English", "aria-label": "Message Mei", className: "field-input" }}
          />
          <button disabled={loading || remaining <= 0 || !input.trim()} className="button primary"><Bi label={T.send} reportable={false} /></button>
        </div>
        {seePlans && remaining <= 0 && <SeePlans />}
      </form>
    </div>
  );
}
