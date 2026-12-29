"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Flag, Trash2 } from "lucide-react";
import { deleteTeachingVideoAction, reportVideoAction } from "@/app/actions/teaching-videos";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { ToneField } from "@/components/FormParts";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { T } from "@/lib/ui-text";

const REPORT = { py: "Jǔbào", en: "Report" };
const DELETE = { py: "Shānchú shìpín", en: "Delete video" };

// Plays a teaching video. When the link stopped working, it says so.
export function TeachingVideoPlayer({ videoId }: { videoId: string }) {
  const [failed, setFailed] = useState(false);
  return failed
    ? <ErrorBox message="The video could not be played. Please reload the page." />
    : <video className="form-video" src={`/api/teaching-video/${videoId}`} controls playsInline preload="metadata" controlsList="nodownload" onError={() => setFailed(true)} />;
}

// Sends a report about a video to the admin.
export function ReportVideoButton({ videoId }: { videoId: string }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function send(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    start(async () => {
      const result = await orNetworkError(reportVideoAction(videoId, note));
      if (!result.ok) return setError(result.error);
      setOpen(false);
      setNote("");
      showToast({ type: "success", py: "Xièxie, guǎnlǐyuán huì kàn", en: "Thank you. The admin will look at it." });
    });
  }

  return (
    <>
      <button type="button" className="button" onClick={() => setOpen(true)}><Flag size={16} aria-hidden="true" /><Bi label={REPORT} reportable={false} /></button>
      {open && (
        <Dialog title={REPORT} onClose={() => setOpen(false)} busy={pending}>
          <form onSubmit={send}>
            <ToneField label={{ py: "Zhège shìpín yǒu shénme wèntí?", en: "What is wrong with this video?" }} value={note} onChange={setNote} min={3} max={500} rows={3} required />
            <ErrorBox message={error} />
            <DialogButtons pending={pending} label={T.send} onCancel={() => setOpen(false)} />
          </form>
        </Dialog>
      )}
    </>
  );
}

// Lets a teacher delete their own video. The app asks first.
export function DeleteVideoButton({ videoId, goTo }: { videoId: string; /** The page to open afterwards. Without it the person stays. */ goTo?: string }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function remove() {
    setAsking(false);
    start(async () => {
      const result = await orNetworkError(deleteTeachingVideoAction(videoId));
      if (!result.ok) return setError(result.error);
      showToast({ type: "success", py: "Yǐ shānchú", en: "Video deleted" });
      if (goTo) router.replace(goTo);
      else router.refresh();
    });
  }

  return (
    <>
      <button type="button" className="button danger" disabled={pending} onClick={() => setAsking(true)}><Trash2 size={16} aria-hidden="true" /><Bi label={DELETE} reportable={false} /></button>
      <ErrorBox message={error} />
      {asking && <ConfirmDialog title={DELETE} message={{ py: "Shìpín huì yǒngyuǎn shānchú, bù néng huīfù", en: "The video and its likes will be removed for good." }} confirmLabel={T.delete} danger onCancel={() => setAsking(false)} onConfirm={remove} />}
    </>
  );
}
