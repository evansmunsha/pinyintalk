"use client";

import { useEffect, useState, useTransition } from "react";
import { Send } from "lucide-react";
import { Bi, ErrorBox } from "@/components/Bi";
import { Help } from "@/components/Help";
import { SwitchRow } from "@/components/SwitchRow";
import { alertsAreOn, alertSupport, sendTest, switchAlertsOff, switchAlertsOn } from "@/lib/phone-alerts-client";
import { showToast } from "@/lib/toast";

type State = "checking" | "none" | "iphone" | "denied" | "off" | "on";

const STEPS = {
  iphone: [
    { py: "Zài Safari lǐ diǎn “Fēnxiǎng”", en: "In Safari, tap Share" },
    { py: "Diǎn “Jiā dào zhǔ píngmù”", en: "Tap Add to Home Screen" },
    { py: "Cóng zhǔ píngmù dǎkāi Pinyin Talk, zài huí dào zhèlǐ", en: "Open Pinyin Talk from the Home Screen and come back here" },
  ],
  denied: [
    { py: "Dǎkāi shǒujī huò liúlǎnqì de shèzhì", en: "Open the settings of your phone or browser" },
    { py: "Zhǎodào Pinyin Talk, diǎn “Tōngzhī”", en: "Find Pinyin Talk and tap Notifications" },
    { py: "Xuǎn “Yǔnxǔ”, zài huí dào zhèlǐ", en: "Choose Allow and come back here" },
  ],
};

// The card "Phone alerts" under Settings, Notifications. The browser asks for permission only after a tap on the switch.
export function PhoneAlerts({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<State>("checking");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  // Looks at what this phone can do and what is on now. It never asks for permission.
  useEffect(() => {
    let gone = false;
    void (async () => {
      const support = alertSupport();
      const next: State = support !== "ok" ? support : Notification.permission === "denied" ? "denied" : (await alertsAreOn()) ? "on" : "off";
      if (!gone) setState(next);
    })();
    return () => { gone = true; };
  }, []);

  async function test() {
    const problem = await sendTest();
    if (problem) return setError(problem);
    showToast({ type: "success", py: "Yǐ fāsòng, kàn nǐ de shǒujī", en: "Sent. Look at your phone." });
  }

  function change(on: boolean) {
    setError("");
    start(async () => {
      const problem = on ? await switchAlertsOn(publicKey) : await switchAlertsOff();
      if (problem === "denied") return setState("denied");
      if (problem) return setError(problem);
      setState(on ? "on" : "off");
      if (on) await test();
    });
  }

  const steps = state === "iphone" || state === "denied" ? STEPS[state] : null;
  return (
    <section className="card form-stack" id="phone-alerts" aria-labelledby="phone-alerts-title">
      <h2 id="phone-alerts-title"><Bi label={{ py: "Shǒujī tíxǐng", en: "Phone alerts" }} reportable={false} /></h2>
      <Help label={{ py: "Méi dǎkāi Pinyin Talk yě huì shōudào", en: "You get them also when the app is closed." }} />
      {(state === "off" || state === "on") && <SwitchRow label={{ py: "Zài zhè ge shǒujī shàng tíxǐng wǒ", en: "Alerts on this phone" }} on={state === "on"} disabled={pending} onChange={change} />}
      {state === "off" && <Help label={{ py: "Dǎkāi yǐhòu, wǒmen mǎshàng fā yí gè cèshì", en: "When you switch it on, we send you a test alert." }} />}
      {state === "on" && (
        <button type="button" className="button" disabled={pending} onClick={() => { setError(""); start(test); }}>
          <Send size={16} aria-hidden="true" /><Bi label={{ py: "Fāsòng cèshì", en: "Send test" }} reportable={false} />
        </button>
      )}
      {state === "none" && <Bi label={{ py: "Zhège liúlǎnqì bù zhīchí shǒujī tíxǐng", en: "This browser cannot show phone alerts." }} reportable={false} />}
      {state === "denied" && <Bi label={{ py: "Nǐ de shǒujī bù yǔnxǔ tíxǐng", en: "Alerts are blocked on this phone. To allow them:" }} reportable={false} />}
      {state === "iphone" && <Bi label={{ py: "Zài iPhone shàng, xiān bǎ Pinyin Talk jiā dào zhǔ píngmù", en: "On an iPhone, first add Pinyin Talk to the Home Screen:" }} reportable={false} />}
      {steps && <ol className="form-tips form-tips--numbers">{steps.map((step) => <li key={step.en}><Bi label={step} reportable={false} /></li>)}</ol>}
      <ErrorBox message={error} />
    </section>
  );
}
