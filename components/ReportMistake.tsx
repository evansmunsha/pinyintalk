"use client";

import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState, useTransition, type KeyboardEvent, type MouseEvent } from "react";
import { Flag, X } from "lucide-react";
import { submitMistakeReport } from "@/app/actions/mistake-reports";
import { Pair } from "@/components/pair";
import { ToneTextInput } from "@/components/ToneTextInput";

const REPORT_LABEL = "Bàogào cuòwù";
const SUBMISSION_ERROR = {
  py: "bàogào wèi néng bǎocún.",
  en: "Your report could not be saved. Please try again.",
};

export function ReportMistake({
  exactText,
  target,
  compact = false,
}: {
  exactText: string;
  target?: { type: "post_owner"; targetId: string };
  compact?: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<{ py: string; en: string } | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; py: string; en: string } | null>(null);
  const [pending, start] = useTransition();
  const fieldId = useId();
  const flaggedText = exactText.slice(0, 1000);
  const flaggedLines = flaggedText.split(/\r?\n/);
  const flaggedPinyin = flaggedLines[0] ?? "";
  const flaggedEnglish = flaggedLines.slice(1).join("\n");

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  function showForm(event: MouseEvent<HTMLSpanElement>) {
    event.preventDefault();
    event.stopPropagation();
    setError(null);
    setToast(null);
    setOpen(true);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLSpanElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      setError(null);
      setToast(null);
      setOpen(true);
    }
  }

  function showSubmissionError(message = SUBMISSION_ERROR) {
    setError(message);
    setToast({ type: "error", ...message });
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    start(async () => {
      try {
        const result = await submitMistakeReport({
          exactText: flaggedText,
          page: pathname || "/",
          note,
          targetType: target?.type ?? "app_label",
          targetId: target?.targetId ?? exactText,
        });
        if (result.ok) {
          setOpen(false);
          setError(null);
          setToast({
            type: "success",
            py: "xièxie nǐ de fǎnkuì.",
            en: "Thank you for helping us improve.",
          });
        } else {
          showSubmissionError(result.error);
        }
      } catch (error) {
        console.error("[mistake-report] submission request failed:", error);
        showSubmissionError();
      }
    });
  }

  return (
    <>
      <span
        role="button"
        tabIndex={0}
        aria-label={REPORT_LABEL}
        title={REPORT_LABEL}
        onClick={showForm}
        onKeyDown={handleKeyDown}
        className={`pt-report-control ${compact ? "pt-report-control-compact h-5 w-5" : "h-7 w-7"} inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border border-stone-400 bg-[var(--pt-button)] text-stone-700 hover:bg-[var(--pt-button-hover)] hover:border-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600`}
      >
        <Flag aria-hidden="true" className={compact ? "h-3 w-3" : "h-4 w-4"} />
      </span>
      {toast && createPortal(
        <div
          role={toast.type === "error" ? "alert" : "status"}
          aria-live={toast.type === "error" ? "assertive" : "polite"}
          className={`fixed right-4 top-4 z-[120] max-w-[calc(100vw-32px)] rounded-lg border border-[var(--pt-line)] bg-[var(--pt-panel)] px-4 py-3 text-sm text-[var(--pt-text)] shadow-lg ${toast.type === "error" ? "border-l-4 border-l-[var(--tone-fourth)]" : "border-l-4 border-l-[var(--pt-accent)]"}`}
        >
          <Pair py={toast.py} en={toast.en} reportable={false} />
        </div>,
        document.body
      )}
      {open && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="mistake-report-title"
            className="max-h-[calc(100dvh-32px)] w-full max-w-[520px] space-y-4 overflow-y-auto rounded-[10px] border border-[var(--pt-line)] bg-[var(--pt-panel)] p-[22px] text-[var(--pt-text)] shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <h2 id="mistake-report-title" className="m-0 text-xl font-semibold">
                <Pair py="Bàogào cuòwù" en="Report a mistake" reportable={false} />
              </h2>
              <button
                type="button"
                aria-label="Close report form"
                onClick={() => setOpen(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center border-0 bg-transparent text-[var(--pt-muted)] hover:text-[var(--pt-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pt-focus)]"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={submit}
              onInvalidCapture={() => showSubmissionError({
                py: "qǐng jiǎnchá nǐ de bàogào.",
                en: "Please describe the correction before sending.",
              })}
              className="space-y-4"
            >
              <div className="space-y-2">
                <div className="text-sm font-medium">
                  <Pair py="nǎ yí duàn wénzì yǒu cuò?" en="Which text was wrong?" reportable={false} />
                </div>
                <div
                  role="textbox"
                  aria-label="Flagged text"
                  aria-readonly="true"
                  aria-multiline="true"
                  tabIndex={0}
                  className="min-h-[110px] w-full rounded-lg border border-[var(--pt-line)] bg-[var(--pt-page)] p-2.5 text-[var(--pt-text)]"
                >
                  <Pair py={flaggedPinyin} en={flaggedEnglish} reportable={false} />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor={`${fieldId}-note`} className="block text-sm font-medium">
                  <Pair py="qǐng jiǎnduǎn shuōmíng wèntí." en="What is wrong, or what should it say?" reportable={false} />
                </label>
                <ToneTextInput
                  as="textarea"
                  value={note}
                  onChange={(value) => {
                    setNote(value);
                    setError(null);
                    setToast(null);
                  }}
                  defaultOpen={false}
                  inputProps={{
                    id: `${fieldId}-note`,
                    required: true,
                    minLength: 3,
                    maxLength: 500,
                    rows: 4,
                    className: "block min-h-[110px] w-full resize-y rounded-lg border border-[var(--pt-line)] bg-[var(--pt-page)] p-2.5 text-[var(--pt-text)]",
                  }}
                />
              </div>

              {error && (
                <p role="alert" className="text-sm text-[var(--tone-fourth)]">
                  <Pair py={error.py} en={error.en} reportable={false} />
                </p>
              )}

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="submit"
                  disabled={pending}
                  className="button primary min-h-11"
                >
                  <Pair py={pending ? "zhèngzài fāsòng" : "tíjiāo"} en={pending ? "Sending…" : "Submit"} reportable={false} />
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => setOpen(false)}
                  className="button min-h-11"
                >
                  <Pair py="qǔxiāo" en="Cancel" reportable={false} />
                </button>
              </div>
            </form>
          </section>
        </div>,
        document.body
      )}
    </>
  );
}
