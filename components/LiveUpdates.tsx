"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { Bi } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { cameFromInside, stepBefore } from "@/lib/came-from";
import { arePlansOpen, LIVE_UNREAD_EVENT, refreshIsHeld, setPlansOpen } from "@/lib/live";
import { GIVE_UP_SECONDS, isPlansPage, LONGEST_WAIT_SECONDS, QUIET_AFTER_MINUTES, QUIET_SECONDS, secondsFor, SLOW_SECONDS, TYPING_PAUSE_SECONDS, type LiveAnswer } from "@/lib/live-rules";
import { NOTICES_READ_EVENT } from "@/lib/mark-read";

const TOUCHES = ["pointerdown", "pointermove", "keydown", "touchstart", "wheel"] as const;
const AFTER_PLANS = "/me/settings";

const mayAsk = () => document.visibilityState === "visible" && navigator.onLine !== false;

// Something the person hears, or a popup or small panel that is open.
const isHearing = () => [...document.querySelectorAll("video")].some((video) => !video.paused && !video.ended && !video.muted) || ("speechSynthesis" in window && window.speechSynthesis.speaking);
const hasPopup = () => document.querySelector('[role="dialog"]') !== null;

// Makes changes appear by themselves, without a refresh by hand. Used once, in app/(app)/layout.tsx.
// It asks the server a tiny question again and again, only while the page is on the screen (times: lib/live-rules.ts).
// When a stamp in the answer is different, the server draws the page again. What the person typed and where they are stays.
export function LiveUpdates() {
  const router = useRouter();
  const path = usePathname();
  const [drawing, startDrawing] = useTransition();
  const [plansClosed, setPlansClosed] = useState(false);
  const moved = useRef<((path: string) => void) | null>(null);
  const firstPath = useRef(path);
  // Only for browsers that do not keep the place by themselves when something new comes in above.
  const place = useRef<{ part: Element; top: number } | null>(null);

  useLayoutEffect(() => {
    if (drawing || !place.current) return;
    const { part, top } = place.current;
    place.current = null;
    const shift = part.isConnected ? part.getBoundingClientRect().top + window.scrollY - top : 0;
    if (shift) window.scrollBy({ top: shift, behavior: "instant" });
  }, [drawing]);

  useEffect(() => {
    let here = firstPath.current;
    let gone = false;
    // The question.
    let timer = 0;
    let asking = false;
    let askAgain = false;
    let lastAsk = 0;
    let problems = 0;
    let lastTouch = Date.now();
    // How often lines in the bell were read on this page. An answer from before that has an old number.
    let reads = 0;
    // The last stamps.
    let settings: string | null = null;
    const pages = new Map<string, string>();
    // The refresh.
    let waiting = false;
    let refreshTimer = 0;
    let lastTyped = 0;
    let composing = false;
    // Plans were switched off while this person was on a plans page.
    let leaving = false;
    let leaveTimer = 0;

    const isQuiet = () => Date.now() - lastTouch > QUIET_AFTER_MINUTES * 60_000;
    const isBusy = () => refreshIsHeld() || composing || Date.now() - lastTyped < TYPING_PAUSE_SECONDS * 1000 || hasPopup() || isHearing();

    function draw() {
      waiting = false;
      if (window.scrollY > 100 && !CSS.supports("overflow-anchor", "auto")) {
        const part = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
        place.current = part && { part, top: part.getBoundingClientRect().top + window.scrollY };
      }
      startDrawing(() => router.refresh());
    }

    // Refreshes once, as soon as the person is not in the middle of something.
    function drawWhenFree() {
      window.clearTimeout(refreshTimer);
      // A hidden page does nothing. Coming back asks again and ends up here.
      if (gone || !waiting || leaving || !mayAsk()) return;
      if (isBusy()) refreshTimer = window.setTimeout(drawWhenFree, 1000);
      else draw();
    }

    function leavePlans() {
      leaving = true;
      const before = stepBefore();
      if (before && !isPlansPage(before) && cameFromInside()) {
        router.back();
        // The browser did not go back: use the fixed page.
        leaveTimer = window.setTimeout(() => router.replace(AFTER_PLANS), 3000);
      } else router.replace(AFTER_PLANS);
    }

    function take(news: LiveAnswer, countIsNew: boolean) {
      if (countIsNew) window.dispatchEvent(new CustomEvent<number>(LIVE_UNREAD_EVENT, { detail: news.unread }));
      const wereOpen = arePlansOpen();
      setPlansOpen(news.plans);
      const before = pages.get(here);
      if ((settings !== null && settings !== news.settings) || (before !== undefined && before !== news.page)) waiting = true;
      settings = news.settings;
      pages.set(here, news.page);
      if (wereOpen && !news.plans && isPlansPage(here)) {
        if (!leaving) leavePlans();
      } else drawWhenFree();
    }

    function plan() {
      window.clearTimeout(timer);
      if (gone || !mayAsk()) return;
      const normal = isQuiet() ? QUIET_SECONDS : secondsFor(here);
      timer = window.setTimeout(() => void ask(), Math.min(normal * 2 ** problems, LONGEST_WAIT_SECONDS) * 1000);
    }

    async function ask() {
      window.clearTimeout(timer);
      if (gone || !mayAsk()) return;
      // Only one question at a time.
      if (asking) {
        askAgain = true;
        return;
      }
      asking = true;
      askAgain = false;
      const about = here;
      const readsBefore = reads;
      lastAsk = Date.now();
      const giveUp = new AbortController();
      const giveUpTimer = window.setTimeout(() => giveUp.abort(), GIVE_UP_SECONDS * 1000);
      let worked = false;
      try {
        const answer = await fetch(`/api/live?path=${encodeURIComponent(about)}`, { cache: "no-store", signal: giveUp.signal });
        if (!answer.ok) throw new Error("not ok");
        const news = (await answer.json()) as LiveAnswer;
        if (gone) return;
        worked = true;
        problems = Date.now() - lastAsk > SLOW_SECONDS * 1000 ? 1 : 0;
        // The person is on another page now: that page gets its own answer.
        if (about === here) take(news, reads === readsBefore);
      } catch {
        // No internet, or a problem on the server. The page stays as it is, and the next wait is longer.
        problems = Math.min(problems + 1, 6);
      } finally {
        window.clearTimeout(giveUpTimer);
        asking = false;
        if (worked && askAgain) void ask();
        else plan();
      }
    }

    // The person is back: ask now. Two of these events often come together, so not twice in two seconds.
    function comeBack() {
      lastTouch = Date.now();
      if (!mayAsk()) return window.clearTimeout(timer);
      problems = 0;
      drawWhenFree();
      if (Date.now() - lastAsk > 2000) void ask();
      else plan();
    }
    function touched() {
      const wasQuiet = isQuiet();
      lastTouch = Date.now();
      if (wasQuiet) comeBack();
    }
    const typed = () => { lastTyped = Date.now(); };
    const composeStart = () => { composing = true; };
    const composeEnd = () => { composing = false; };
    const wereRead = () => { reads += 1; };

    moved.current = (next) => {
      if (next === here) return;
      here = next;
      window.clearTimeout(leaveTimer);
      if (!leaving) drawWhenFree();
      else if (isPlansPage(next)) router.replace(AFTER_PLANS);
      else {
        leaving = false;
        // The page from before may still show the Plans row. It is drawn again before the popup opens.
        draw();
        setPlansClosed(true);
      }
      void ask();
    };

    document.addEventListener("visibilitychange", comeBack);
    window.addEventListener("focus", comeBack);
    window.addEventListener("online", comeBack);
    window.addEventListener(NOTICES_READ_EVENT, wereRead);
    TOUCHES.forEach((name) => window.addEventListener(name, touched, { passive: true, capture: true }));
    document.addEventListener("input", typed, true);
    document.addEventListener("compositionstart", composeStart, true);
    document.addEventListener("compositionend", composeEnd, true);
    document.addEventListener("focusout", composeEnd, true);
    void ask();

    return () => {
      gone = true;
      moved.current = null;
      [timer, refreshTimer, leaveTimer].forEach((one) => window.clearTimeout(one));
      document.removeEventListener("visibilitychange", comeBack);
      window.removeEventListener("focus", comeBack);
      window.removeEventListener("online", comeBack);
      window.removeEventListener(NOTICES_READ_EVENT, wereRead);
      TOUCHES.forEach((name) => window.removeEventListener(name, touched, { capture: true }));
      document.removeEventListener("input", typed, true);
      document.removeEventListener("compositionstart", composeStart, true);
      document.removeEventListener("compositionend", composeEnd, true);
      document.removeEventListener("focusout", composeEnd, true);
    };
  }, [router]);

  // Another page opened: its first stamp is asked at once.
  useEffect(() => {
    firstPath.current = path;
    moved.current?.(path);
  }, [path]);

  if (!plansClosed) return null;
  const close = () => setPlansClosed(false);
  return (
    <Dialog title={{ py: "Jìhuà", en: "Plans" }} onClose={close}>
      <p role="status"><Bi label={{ py: "Jìhuà xiànzài méiyǒu kāifàng", en: "Plans are not open now." }} reportable={false} /></p>
      <div className="app-dialog-actions">
        <button type="button" className="button primary" data-focus="" onClick={close}><Bi label={{ py: "Hǎo de", en: "OK" }} align="center" reportable={false} /></button>
      </div>
    </Dialog>
  );
}
