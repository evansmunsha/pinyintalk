"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useState, useTransition } from "react";
import { submitMistakeReport } from "@/app/actions/mistake-reports";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { Pair } from "@/components/pair";
import { InsideReport } from "@/components/ReportMistake";
import { ToneTextInput } from "@/components/ToneTextInput";
import { openGate } from "@/lib/gate";
import { REPORT_EVENT, type ReportRequest, type ReportTarget } from "@/lib/open-report";
import { REPORT_CHOICES, type ReportChoice, reportNote } from "@/lib/report-words";
import { showToast } from "@/lib/toast";

// Shows the popup when a flag is tapped. Used once, in app/layout.tsx. It is not inside the button or card of the flag,
// so a tap in the popup never presses that button, and the popup stays when a short message or a card goes away.
export function ReportHost() {
  const [request, setRequest] = useState<(ReportRequest & { round: number }) | null>(null);
  useEffect(() => {
    let round = 0;
    const show = (event: Event) => setRequest({ ...(event as CustomEvent<ReportRequest>).detail, round: (round += 1) });
    window.addEventListener(REPORT_EVENT, show);
    return () => window.removeEventListener(REPORT_EVENT, show);
  }, []);
  if (!request) return null;
  return <MistakeReportDialog key={request.round} exactText={request.exactText} target={request.target} labelKey={request.labelKey} onClose={() => setRequest(null)} />;
}

// The "Report a mistake" popup. The post menu opens it too. Nothing in it has a flag (InsideReport).
export function MistakeReportDialog({ exactText, target, labelKey, onClose }: {
  exactText: string;
  labelKey?: string;
  target?: ReportTarget;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const [note, setNote] = useState("");
  const [choice, setChoice] = useState<ReportChoice | null>(null);
  const [error, setError] = useState<{ py: string; en: string } | null>(null);
  const [pending, start] = useTransition();
  const noteId = useId();
  const flaggedText = exactText.slice(0, 1000);
  const [firstLine = "", ...otherLines] = flaggedText.split(/\r?\n/);

  // A choice like "The pinyin is wrong" says enough. "Something else" and a correction for the writer of a post need words.
  const noteNeeded = Boolean(target) || choice === "other";

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    start(async () => {
      try {
        const result = await submitMistakeReport({
          exactText: flaggedText,
          page: pathname || "/",
          note: target || !choice ? note : reportNote(choice, note),
          targetType: target?.type ?? "app_label",
          targetId: target?.targetId ?? labelKey ?? flaggedText,
        });
        if (!result.ok) return openGate(result.error.en) ? undefined : setError(result.error);
        onClose();
        showToast({ type: "success", py: "Xièxie nǐ de fǎnkuì", en: "Thank you for helping us improve" });
      } catch (submitError) {
        console.error("[mistake-report] submission request failed:", submitError);
        setError({ py: "Bàogào wèi néng bǎocún", en: "Your report could not be saved. Please try again." });
      }
    });
  }

  return (
    <InsideReport.Provider value={true}>
    <Dialog title={{ py: "Bàogào cuòwù", en: "Report a mistake" }} onClose={onClose} busy={pending}>
      <form onSubmit={submit}>
        <div className="app-quote"><Pair py={firstLine} en={otherLines.join("\n")} /></div>
        {/* Words in the app are also spoken by Mei. A post of a person is not, so there only the note is needed. */}
        {!target && (
          <fieldset className="report-choices">
            <legend><Pair py="Nǎlǐ bú duì?" en="What is wrong?" /></legend>
            {REPORT_CHOICES.map((item) => (
              <label key={item.value} className="form-choice">
                <input type="radio" name={`${noteId}-choice`} value={item.value} checked={choice === item.value} onChange={() => setChoice(item.value)} />
                <Pair py={item.py} en={item.en} />
              </label>
            ))}
          </fieldset>
        )}
        <div className="app-dialog-field">
          <label htmlFor={noteId}><Pair py={noteNeeded ? "Qǐng jiǎnduǎn shuōmíng wèntí" : "Yīnggāi zěnme xiě? (kě xuǎn)"} en={noteNeeded ? "What is wrong, or what should it say?" : "What should it say? (optional)"} /></label>
          <ToneTextInput as="textarea" value={note} onChange={setNote} inputProps={{ id: noteId, required: noteNeeded, minLength: noteNeeded ? 3 : undefined, maxLength: 440, rows: 3 }} />
        </div>
        {error && <p role="alert"><Pair py={error.py} en={error.en} /></p>}
        <DialogButtons pending={pending} disabled={!target && !choice} label={{ py: "Tíjiāo", en: "Submit" }} onCancel={onClose} />
      </form>
    </Dialog>
    </InsideReport.Provider>
  );
}
