"use client";

import { useEffect, useRef, useState } from "react";
import { CircleCheck, CircleX, LoaderCircle, Pause, Play, RefreshCw, Square } from "lucide-react";
import { checkSoundAction, remakeSoundAction } from "@/app/actions/sounds";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FollowWords } from "@/components/FollowWords";
import { Help } from "@/components/Help";
import { Pair } from "@/components/pair";
import { TabRow } from "@/components/TabRow";
import { leavePlayer, playSound, stopSound, usePlayer } from "@/lib/player";
import { orNetworkError } from "@/lib/safe-action";
import type { SoundRow } from "@/lib/sound-check";
import { showToast } from "@/lib/toast";
import { errorLabel } from "@/lib/ui-text";
import { clipAddress } from "@/lib/useMeiVoice";
import { useOnScreen } from "@/lib/useOnScreen";
import { clipHere, ClipProblem, forgetClip, loadQuietly, localClip } from "@/lib/wave";

const GOOD = { py: "Zhège shēngyīn duì", en: "This sound is good" };
const WRONG = { py: "Zhège shēngyīn bú duì", en: "This sound is wrong" };
const NOT_CHECKED = { py: "Hái méi jiǎnchá", en: "Not checked yet" };
const AGAIN = { py: "Chóng zuò zhège shēngyīn", en: "Make this audio again" };

type Show = "all" | "wrong" | "open";
const fits = (row: SoundRow, show: Show) => show === "all" || (show === "wrong" ? row.verdict === "wrong" : row.verdict === null || row.verdict === "new");

// "check" lets the admin hear a sound that is marked as wrong. The time makes the phone take the newest sound.
const addressOf = (row: SoundRow) => `${clipAddress(row.speech)}&check=${row.remadeAt ? Date.parse(row.remadeAt) : 1}`;

// Plays one phrase. A saved sound loads quietly when the row comes into view, so it plays in the same moment as the tap.
function Listen({ row }: { row: SoundRow }) {
  const button = useRef<HTMLButtonElement>(null);
  const [me] = useState<object>(() => ({}));
  const [busy, setBusy] = useState(false);
  const player = usePlayer();
  const playing = player.who === me && player.playing;
  const src = addressOf(row);
  useOnScreen(button, () => loadQuietly(src), src);
  useEffect(() => () => leavePlayer(me), [me]);

  async function play() {
    if (busy) return;
    if (playing) return stopSound(me);
    setBusy(!clipHere(src));
    try {
      // A phrase nobody played before has no sound yet. This tap makes it.
      const make: RequestInit = { headers: { "X-Make": "1" } };
      const url = clipHere(src) ?? await localClip(src, make).catch(() => localClip(src, make));
      setBusy(false);
      // The same second try as for learners, when the phone cannot play the file.
      const follow = `sound:${row.speech}`;
      await playSound(me, url, { follow }).catch(async (problem: unknown) => {
        if (!(problem instanceof DOMException) || problem.name === "NotAllowedError") throw problem;
        forgetClip(src);
        return playSound(me, await localClip(src, { ...make, cache: "reload" }), { follow });
      });
    } catch (error) {
      setBusy(false);
      // The browser's own words for a broken file help nobody. The server's words do.
      showToast({ type: "error", ...errorLabel(error instanceof ClipProblem && error.status >= 400 ? error.message : "The sound could not load. Tap to try again.") });
    }
  }
  return (
    <button ref={button} type="button" className={`play-button${playing ? " play-button--on" : ""}`} onClick={play} aria-label={`Play ${row.pinyin}`} aria-busy={busy}>
      {busy ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
    </button>
  );
}

// All phrases with their buttons, the numbers on top, and "make all again".
export function SoundList({ rows: saved, ready }: { rows: SoundRow[]; ready: boolean }) {
  const [rows, setRows] = useState(saved);
  const [show, setShow] = useState<Show>("all");
  const [error, setError] = useState("");
  // The phrase that is saved or made right now. Only one at a time.
  const [working, setWorking] = useState<string | null>(null);
  const [asking, setAsking] = useState<"one" | "all" | null>(null);
  const [one, setOne] = useState<SoundRow | null>(null);
  const [progress, setProgress] = useState<{ done: number; of: number } | null>(null);
  const stopped = useRef(false);

  // Leaving the page stops the work after the sound that is being made now. Nothing goes on in the background.
  useEffect(() => { stopped.current = false; return () => { stopped.current = true; }; }, []);

  const change = (speech: string, next: Partial<SoundRow>) => setRows((all) => all.map((row) => (row.speech === speech ? { ...row, ...next } : row)));
  const count = (which: Show) => rows.filter((row) => fits(row, which)).length;
  const visible = rows.filter((row) => fits(row, show));
  // Good sounds stay. The ones that were never made again come first, so tomorrow it goes on where it stopped today.
  const queue = visible.filter((row) => row.verdict !== "good").sort((a, b) => (a.remadeAt ?? "").localeCompare(b.remadeAt ?? ""));

  async function check(row: SoundRow, verdict: "good" | "wrong") {
    setError("");
    setWorking(row.speech);
    const result = await orNetworkError(checkSoundAction({ speech: row.speech, verdict }));
    setWorking(null);
    if (result.ok) change(row.speech, { verdict });
    else setError(result.error);
  }

  async function remake(row: SoundRow): Promise<boolean> {
    setWorking(row.speech);
    const result = await orNetworkError(remakeSoundAction({ speech: row.speech }));
    setWorking(null);
    if (!result.ok) { setError(result.error); return false; }
    change(row.speech, { verdict: "new", remadeAt: result.remadeAt });
    return true;
  }

  // One after the other. It stops at the first problem, at the daily limit, after "Stop", or when the page closes.
  async function remakeAll(list: SoundRow[]) {
    setError("");
    stopped.current = false;
    for (let done = 0; done < list.length && !stopped.current; done++) {
      setProgress({ done, of: list.length });
      if (!(await remake(list[done]))) break;
    }
    setProgress(null);
  }

  async function remakeOne(row: SoundRow) {
    setError("");
    if (await remake(row)) showToast({ type: "success", py: "Hǎo le, qǐng zài tīng yí cì", en: "The new sound is ready. Please listen again." });
  }

  const checked = rows.filter((row) => row.verdict === "good" || row.verdict === "wrong").length;
  const wrong = count("wrong");
  const busy = working !== null || progress !== null;

  return (
    <div className="form-stack">
      <div className="card form-stack" role="status">
        <Bi label={{ py: `Jiǎnchá le ${checked} gè, yígòng ${rows.length} gè`, en: `${checked} of ${rows.length} checked` }} align="start" reportable={false} />
        <Bi label={{ py: `${wrong} gè bú duì`, en: `${wrong} marked as wrong` }} align="start" reportable={false} />
      </div>
      <TabRow label="Which sounds" active={show} onChoose={(key) => setShow(key as Show)} panelId="sound-list" tabs={[
        { key: "all", label: { py: "Quánbù", en: "All" } },
        { key: "wrong", label: { py: "Bú duì", en: "Wrong" }, count: wrong },
        { key: "open", label: NOT_CHECKED },
      ]} />
      <ErrorBox message={error} />
      {progress ? (
        <div className="card form-stack" role="status">
          <Bi label={{ py: `Zhèngzài zuò dì ${progress.done + 1} gè, yígòng ${progress.of} gè`, en: `Making sound ${progress.done + 1} of ${progress.of}. Please keep this page open.` }} align="start" reportable={false} />
          <div className="button-row"><button type="button" className="button danger" onClick={() => { stopped.current = true; }}><Square size={16} aria-hidden="true" /><Bi label={{ py: "Tíngzhǐ", en: "Stop" }} reportable={false} /></button></div>
        </div>
      ) : ready && queue.length > 0 && (
        <div className="button-row">
          <button type="button" className="button" disabled={busy} onClick={() => setAsking("all")}><RefreshCw size={16} aria-hidden="true" /><Bi label={{ py: `Chóng zuò zhèxiē shēngyīn (${queue.length})`, en: `Make all in this list again (${queue.length})` }} reportable={false} /></button>
        </div>
      )}

      <div id="sound-list" role="tabpanel" aria-labelledby={`sound-list-${show}`} className="form-stack">
        {visible.length === 0 && <div className="card"><Bi label={{ py: "Zhèlǐ méiyǒu shēngyīn", en: "No sounds here" }} reportable={false} /></div>}
        {visible.map((row) => (
          <article key={row.speech} className="card form-stack" aria-busy={working === row.speech}>
            <div className="sound-row">
              <Listen row={row} />
              <FollowWords id={`sound:${row.speech}`}><Pair py={row.pinyin} en={row.meaning} reportable={false} words /></FollowWords>
            </div>
            <p className="sound-state" data-state={row.verdict ?? "open"}>
              {row.verdict === "good" ? <CircleCheck size={16} aria-hidden="true" /> : row.verdict === "wrong" ? <CircleX size={16} aria-hidden="true" /> : null}
              <Bi label={row.verdict === "good" ? { py: "Duì", en: "Good" } : row.verdict === "wrong" ? { py: "Bú duì", en: "Wrong" } : row.verdict === "new" ? { py: "Xīn de, qǐng zài tīng", en: "New sound, please listen again" } : NOT_CHECKED} align="start" reportable={false} />
            </p>
            {ready && (
              <div className="button-row">
                <button type="button" className="button" aria-pressed={row.verdict === "good"} disabled={busy} onClick={() => check(row, "good")}><Bi label={GOOD} reportable={false} /></button>
                <button type="button" className="button" aria-pressed={row.verdict === "wrong"} disabled={busy} onClick={() => check(row, "wrong")}><Bi label={WRONG} reportable={false} /></button>
                {row.verdict === "wrong" && (
                  <button type="button" className="button primary" disabled={busy} onClick={() => { setOne(row); setAsking("one"); }}>
                    {working === row.speech ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <RefreshCw size={16} aria-hidden="true" />}<Bi label={AGAIN} reportable={false} />
                  </button>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
      <Help label={{ py: "Měi tiān zuì duō chóng zuò sìshí gè", en: "At most 40 sounds a day can be made again. Each one uses the voice one time." }} />

      {asking === "one" && one && (
        <ConfirmDialog title={AGAIN} message={{ py: one.pinyin, en: `Mei says “${one.meaning}” again. This uses the voice one time.` }} confirmLabel={{ py: "Chóng zuò", en: "Make again" }} onCancel={() => setAsking(null)} onConfirm={() => { setAsking(null); void remakeOne(one); }} />
      )}
      {asking === "all" && (
        <ConfirmDialog title={{ py: "Chóng zuò zhèxiē shēngyīn", en: "Make these sounds again" }} message={{ py: `${queue.length} gè shēngyīn, yí gè yí gè zuò`, en: `${queue.length} sounds, one after the other, at most 40 a day. Sounds marked as good stay as they are. Keep this page open.` }} confirmLabel={{ py: "Kāishǐ", en: "Start" }} onCancel={() => setAsking(null)} onConfirm={() => { setAsking(null); void remakeAll(queue); }} />
      )}
    </div>
  );
}
