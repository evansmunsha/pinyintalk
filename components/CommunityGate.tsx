"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { LoaderCircle, Mail } from "lucide-react";
import { sendEmailCheckAction } from "@/app/actions/account";
import { answerAdultAction } from "@/app/actions/adult";
import { signOutAction } from "@/app/actions/auth";
import { Bi, ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { CheckField } from "@/components/FormParts";
import { Help } from "@/components/Help";
import { UNDER_AGE_DAYS } from "@/lib/config";
import { GATE, GATE_EVENT, type GateKind } from "@/lib/gate";
import { clearOfflineCopies } from "@/lib/offline-copies";
import { forgetPhone } from "@/lib/phone-alerts-client";
import { orNetworkError } from "@/lib/safe-action";

const WAIT = { py: "Qǐng shāo děng…", en: "Please wait…" };
const SENT = { py: "Yǐ fāsòng. Qǐng kàn nǐ de yóuxiāng", en: "We sent a link. Please check your email, also the spam folder." };

// Sends the "confirm your email" link again. The limit, 3 an hour, is on the server.
function useSendAgain() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const send = () => {
    setError("");
    start(async () => {
      const result = await orNetworkError(sendEmailCheckAction());
      if (result.ok) setSent(true);
      else setError(result.error);
    });
  };
  return { sent, error, pending, send };
}

// The calm amber line on top of every page until the email is confirmed.
// "from" is the day an older account must have confirmed, for example "Jan 13, 2027".
export function EmailBanner({ blocked, from }: { blocked: boolean; from: { py: string; en: string } | null }) {
  const again = useSendAgain();
  const words = from
    ? { py: `Cóng ${from.py} qǐ, quèrèn yóuxiāng cái néng fātiě`, en: `From ${from.en} you need to confirm your email to post.` }
    : blocked
      ? { py: "Qǐng quèrèn yóuxiāng, ránhòu cái néng fātiě", en: "Please confirm your email to post and write." }
      : { py: "Qǐng quèrèn nǐ de yóuxiāng", en: "Please confirm your email." };
  return (
    <section className="email-banner" aria-label="Confirm your email">
      <div className="email-banner-row" data-long={from ? "" : undefined}>
        <Mail size={20} aria-hidden="true" />
        <span role="status"><Bi label={again.sent ? SENT : words} reportable={false} /></span>
        {!again.sent && <button type="button" className="button" disabled={again.pending} onClick={again.send}><Bi label={again.pending ? WAIT : { py: "Zài fā yí cì", en: "Send again" }} align="center" reportable={false} /></button>}
      </div>
      <ErrorBox message={again.error} />
    </section>
  );
}

function EmailPopup({ onClose }: { onClose: () => void }) {
  const again = useSendAgain();
  return (
    <Dialog title={{ py: "Quèrèn yóuxiāng", en: "Confirm your email" }} onClose={onClose} busy={again.pending}>
      <p role="status"><Bi label={again.sent ? SENT : GATE.email} reportable={false} /></p>
      <ErrorBox message={again.error} />
      <div className="app-dialog-actions">
        <button type="button" className="button" disabled={again.pending} onClick={onClose}><Bi label={{ py: "Guānbì", en: "Close" }} align="center" reportable={false} /></button>
        {!again.sent && <button type="button" className="button primary" disabled={again.pending} onClick={again.send}><Bi label={again.pending ? WAIT : { py: "Zài fā yí cì", en: "Send it again" }} align="center" reportable={false} /></button>}
      </div>
    </Dialog>
  );
}

// One question for accounts from before the tick box. The X closes it: reading and practising still work,
// and it comes back the next time the app opens, or when the person wants to write to others.
function AdultPopup({ onClose, onYes }: { onClose: () => void; onYes: () => void }) {
  const [ticked, setTicked] = useState(false);
  const [saidNo, setSaidNo] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function answer(yes: boolean) {
    setError("");
    start(async () => {
      const result = await orNetworkError(answerAdultAction(yes));
      if (!result.ok) setError(result.error);
      else if (yes) onYes();
      // The account is locked now. The next page says so, and the question never comes back.
      else if ("locked" in result && result.locked) window.location.assign("/locked");
      else setSaidNo(true);
    });
  }

  function leave() {
    start(async () => {
      await clearOfflineCopies();
      await forgetPhone();
      await signOutAction();
    });
  }

  if (saidNo) {
    return (
      <Dialog title={{ py: "Xièxie nǐ de chéngshí", en: "Thank you for being honest" }} onClose={leave} busy={pending} mustAnswer>
        <Bi label={{ py: "Pinyin Talk zhǐ gěi shíbā suì yǐshàng de rén yòng. Huānyíng nǐ yǐhòu zài lái", en: `Pinyin Talk is only for people 18 and older. When you tap OK you are signed out. You are welcome when you are 18.` }} reportable={false} />
        <div className="app-dialog-actions">
          <button type="button" className="button primary" data-focus="" disabled={pending} onClick={leave}>{pending && <LoaderCircle size={18} className="spin" aria-hidden="true" />}<Bi label={{ py: "Hǎo de, zàijiàn", en: "OK, goodbye" }} align="center" reportable={false} /></button>
        </div>
      </Dialog>
    );
  }
  return (
    <Dialog title={{ py: "Nǐ mǎn shíbā suì le ma?", en: "Are you 18 or older?" }} onClose={onClose} busy={pending}>
      <Bi label={{ py: "Pinyin Talk shì gěi shíbā suì yǐshàng de rén yòng de", en: "Pinyin Talk is for people 18 and older." }} reportable={false} />
      <Help label={{ py: "Rúguǒ méiyǒu, zhànghào huì suǒ shàng, sānshí tiān hòu shānchú", en: `If you say No, your account is locked. After ${UNDER_AGE_DAYS} days the account is removed.` }} />
      <CheckField checked={ticked} onChange={setTicked}><Bi label={{ py: "Wǒ yǐjīng mǎn shíbā suì", en: "I am 18 or older" }} reportable={false} /></CheckField>
      <ErrorBox message={error} />
      <div className="app-dialog-actions">
        <button type="button" className="button" disabled={pending} onClick={() => answer(false)}><Bi label={{ py: "Méiyǒu", en: "No" }} align="center" reportable={false} /></button>
        <button type="button" className="button primary" disabled={pending || !ticked} onClick={() => answer(true)}><Bi label={pending ? WAIT : { py: "Shì de, wǒ mǎn shíbā suì", en: "Yes, I am 18 or older" }} align="center" reportable={false} /></button>
      </div>
    </Dialog>
  );
}

const CLOSED = "asked-18";
const wasClosed = () => {
  try {
    return window.sessionStorage.getItem(CLOSED) === "1";
  } catch {
    return false;
  }
};

// The one place for both popups. It sits in the frame of the app and waits for the event of lib/gate.ts.
export function CommunityGate({ askAdult }: { askAdult: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState<GateKind | null>(null);
  const [away, setAway] = useState(false);
  // On the server it counts as closed, so the popup is only drawn in the browser.
  const closedBefore = useSyncExternalStore(() => () => undefined, wasClosed, () => true);

  useEffect(() => {
    const show = (event: Event) => setOpen((event as CustomEvent<GateKind>).detail);
    window.addEventListener(GATE_EVENT, show);
    return () => window.removeEventListener(GATE_EVENT, show);
  }, []);

  function closeAdult() {
    try {
      window.sessionStorage.setItem(CLOSED, "1");
    } catch {
      // A private window cannot remember it. Then it is asked again on the next page load.
    }
    setAway(true);
    setOpen(null);
  }

  if (open === "email") return <EmailPopup onClose={() => setOpen(null)} />;
  if (open === "adult" || (askAdult && !away && !closedBefore)) {
    return <AdultPopup onClose={closeAdult} onYes={() => { setAway(true); setOpen(null); router.refresh(); }} />;
  }
  return null;
}
