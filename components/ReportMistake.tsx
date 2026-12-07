"use client";

import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { useId, useState, useTransition, type KeyboardEvent, type MouseEvent } from "react";
import { submitMistakeReport } from "@/app/actions/mistake-reports";
import { Pinyin } from "@/components/Pinyin";
import { ToneTextInput } from "@/components/ToneTextInput";

const REPORT_LABEL = "Bàogào cuòwù";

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
  const [reported, setReported] = useState(false);
  const [text, setText] = useState(exactText.slice(0, 1000));
  const [note, setNote] = useState("");
  const [error, setError] = useState<{ py: string; en: string } | null>(null);
  const [pending, start] = useTransition();
  const fieldId = useId();

  function showForm(event: MouseEvent<HTMLSpanElement>) {
    event.preventDefault();
    event.stopPropagation();
    setText(exactText.slice(0, 1000));
    setError(null);
    setOpen(true);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLSpanElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      setText(exactText.slice(0, 1000));
      setError(null);
      setOpen(true);
    }
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    start(async () => {
      const result = await submitMistakeReport({
        exactText: text,
        page: pathname || "/",
        note,
        targetType: target?.type ?? "app_label",
        targetId: target?.targetId ?? exactText,
      });
      if (result.ok) {
        setOpen(false);
        setReported(true);
      } else {
        setError(result.error);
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
        <svg aria-hidden="true" viewBox="0 0 16 16" className={compact ? "h-3 w-3" : "h-4 w-4"} fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 14V2m1 1h8l-2 2 2 2H4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {reported && (
        <span role="status" className="mt-1 flex flex-col text-xs text-emerald-800">
          <span><Pinyin text="xièxie nǐ de fǎnkuì." reportable={false} /></span>
          <span>Thank you for helping us improve.</span>
        </span>
      )}
      {open && createPortal(
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-3 sm:items-center">
          <section role="dialog" aria-modal="true" aria-labelledby="mistake-report-title" className="max-h-[90dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <h2 id="mistake-report-title" className="text-lg font-semibold">
                <span className="block"><Pinyin text="bàogào cuòwù" reportable={false} /></span>
                <span className="text-sm font-normal text-stone-600">Report a mistake</span>
              </h2>
              <button type="button" aria-label="Close report form" onClick={() => setOpen(false)} className="min-h-11 min-w-11 rounded-full border border-stone-300 text-xl">×</button>
            </div>
            <form onSubmit={submit} className="space-y-3">
              <div className="space-y-1">
                <label htmlFor={`${fieldId}-text`} className="block text-sm font-medium"><Pinyin text="nǎ yí duàn wénzì yǒu cuò?" reportable={false} /> <span className="font-normal text-stone-600">Which text was wrong?</span></label>
                <ToneTextInput
                  as="textarea"
                  value={text}
                  onChange={setText}
                  defaultOpen={false}
                  inputProps={{ id: `${fieldId}-text`, required: true, maxLength: 1000, rows: 3, className: "w-full rounded-xl border border-stone-300 p-3" }}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={`${fieldId}-note`} className="block text-sm font-medium"><Pinyin text="qǐng jiǎnduǎn shuōmíng wèntí." reportable={false} /> <span className="font-normal text-stone-600">What is wrong, or what should it say?</span></label>
                <ToneTextInput
                  as="textarea"
                  value={note}
                  onChange={setNote}
                  defaultOpen={false}
                  inputProps={{ id: `${fieldId}-note`, required: true, minLength: 3, maxLength: 500, rows: 3, className: "w-full rounded-xl border border-stone-300 p-3" }}
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-red-800">
                  <span className="block"><Pinyin text={error.py} reportable={false} /></span>
                  <span>{error.en}</span>
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" disabled={pending} onClick={() => setOpen(false)} className="min-h-12 rounded-xl border border-stone-300">
                  <span className="block text-sm"><Pinyin text="qǔxiāo" reportable={false} /></span><span className="text-xs">Cancel</span>
                </button>
                <button type="submit" disabled={pending} className="min-h-12 rounded-xl bg-teal-700 text-white disabled:opacity-60">
                  <span className="block text-sm"><Pinyin text={pending ? "zhèngzài fāsòng" : "fāsòng"} reportable={false} /></span>
                  <span className="text-xs">{pending ? "Sending…" : "Send"}</span>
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
