"use client";

import { usePathname } from "next/navigation";
import { useId, useState, useTransition, type SyntheticEvent } from "react";
import { Flag } from "lucide-react";
import { submitMistakeReport } from "@/app/actions/mistake-reports";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { Pair } from "@/components/pair";
import { ToneTextInput } from "@/components/ToneTextInput";
import { showToast } from "@/lib/toast";

type Target = { type: "post_owner"; targetId: string };

// The tiny flag beside a label. It means "there is a mistake in these words".
// Without a target the report goes to the admin. With a target it goes to the owner of that post.
export function ReportMistake({ exactText, target, labelKey, compact = false }: {
  exactText: string;
  /** Tells the admin exactly which label to correct. */
  labelKey?: string;
  target?: Target;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);

  // Labels often sit inside a link or button, so the tap must not reach it.
  function show(event: SyntheticEvent) {
    event.preventDefault();
    event.stopPropagation();
    setOpen(true);
  }

  return (
    <>
      <span
        role="button"
        tabIndex={0}
        aria-label="Report a mistake"
        title="Report a mistake"
        onClick={show}
        onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") show(event); }}
        className={`pt-report-control ${compact ? "pt-report-control-compact h-5 w-5" : "h-7 w-7"} inline-flex shrink-0 cursor-pointer items-center justify-center`}
      >
        <Flag aria-hidden="true" className={compact ? "h-3 w-3" : "h-4 w-4"} />
      </span>
      {open && <MistakeReportDialog exactText={exactText} target={target} labelKey={labelKey} onClose={() => setOpen(false)} />}
    </>
  );
}

// The "Report a mistake" popup. The post menu opens it too.
export function MistakeReportDialog({ exactText, target, labelKey, onClose }: {
  exactText: string;
  labelKey?: string;
  target?: Target;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const [note, setNote] = useState("");
  const [error, setError] = useState<{ py: string; en: string } | null>(null);
  const [pending, start] = useTransition();
  const noteId = useId();
  const flaggedText = exactText.slice(0, 1000);
  const [firstLine = "", ...otherLines] = flaggedText.split(/\r?\n/);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    start(async () => {
      try {
        const result = await submitMistakeReport({
          exactText: flaggedText,
          page: pathname || "/",
          note,
          targetType: target?.type ?? "app_label",
          targetId: target?.targetId ?? labelKey ?? flaggedText,
        });
        if (!result.ok) return setError(result.error);
        onClose();
        showToast({ type: "success", py: "Xièxie nǐ de fǎnkuì", en: "Thank you for helping us improve" });
      } catch (submitError) {
        console.error("[mistake-report] submission request failed:", submitError);
        setError({ py: "Bàogào wèi néng bǎocún", en: "Your report could not be saved. Please try again." });
      }
    });
  }

  return (
    <Dialog title={{ py: "Bàogào cuòwù", en: "Report a mistake" }} onClose={onClose} busy={pending}>
      <form onSubmit={submit}>
        <div className="app-quote"><Pair py={firstLine} en={otherLines.join("\n")} reportable={false} /></div>
        <div className="app-dialog-field">
          <label htmlFor={noteId}><Pair py="Qǐng jiǎnduǎn shuōmíng wèntí" en="What is wrong, or what should it say?" reportable={false} /></label>
          <ToneTextInput as="textarea" value={note} onChange={setNote} inputProps={{ id: noteId, required: true, minLength: 3, maxLength: 500, rows: 3 }} />
        </div>
        {error && <p role="alert"><Pair py={error.py} en={error.en} reportable={false} /></p>}
        <DialogButtons pending={pending} label={{ py: "Tíjiāo", en: "Submit" }} onCancel={onClose} />
      </form>
    </Dialog>
  );
}
