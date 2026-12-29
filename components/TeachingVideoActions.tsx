"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { EllipsisVertical, Image as PictureIcon, Trash2 } from "lucide-react";
import { deleteTeachingVideoAction, reportVideoAction, setThumbnailAction, setVideoInCommunityAction } from "@/app/actions/teaching-videos";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { ReportDialog } from "@/components/ReportDialog";
import { SwitchRow } from "@/components/SwitchRow";
import { ThumbnailPicker } from "@/components/ThumbnailPicker";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { T } from "@/lib/ui-text";

const DELETE = { py: "Shānchú shìpín", en: "Delete video" };
const CHANGE = { py: "Huàn fēngmiàn", en: "Change thumbnail" };

// Plays a teaching video in its own shape: play, pause, the time bar and full screen. It never starts by itself.
// When the link stopped working, it says so.
export function TeachingVideoPlayer({ videoId, thumb }: { videoId: string; thumb: string | null }) {
  const [failed, setFailed] = useState(false);
  return failed
    ? <ErrorBox message="The video could not be played. Please reload the page." />
    : <video className="video-player" src={`/api/teaching-video/${videoId}${thumb ? "" : "#t=0.01"}`} poster={thumb ?? undefined} controls playsInline preload="metadata" disablePictureInPicture controlsList="nodownload noplaybackrate noremoteplayback" onError={() => setFailed(true)} />;
}

// The three dots on a video: report it to the admin.
export function VideoMenu({ videoId }: { videoId: string }) {
  const [view, setView] = useState<"closed" | "menu" | "report">("closed");
  const close = () => setView("closed");
  return (
    <>
      <button type="button" className="app-icon-button" aria-label="Video menu" aria-haspopup="dialog" onClick={() => setView("menu")}><EllipsisVertical size={18} aria-hidden="true" /></button>
      {view === "menu" && (
        <Dialog title={{ py: "Shìpín", en: "Video" }} onClose={close}>
          <div className="app-dialog-stack"><button type="button" className="button" onClick={() => setView("report")}><Bi label={{ py: "Jǔbào shìpín", en: "Report this video" }} reportable={false} /></button></div>
        </Dialog>
      )}
      {view === "report" && <ReportDialog question={{ py: "Zhège shìpín yǒu shénme wèntí?", en: "What is wrong with this video?" }} onSend={(note) => reportVideoAction(videoId, note)} onClose={close} />}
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
      {asking && <ConfirmDialog title={DELETE} message={{ py: "Shìpín huì yǒngyuǎn shānchú, bù néng huīfù", en: "The video, its likes and its comments will be removed for good." }} confirmLabel={T.delete} danger onCancel={() => setAsking(false)} onConfirm={remove} />}
    </>
  );
}

// "Also show this video in Community", on the page My videos.
export function CommunitySwitch({ videoId, initial }: { videoId: string; initial: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function change(next: boolean) {
    setError("");
    setOn(next);
    start(async () => {
      const result = await orNetworkError(setVideoInCommunityAction(videoId, next));
      if (!result.ok) { setOn(!next); return setError(result.error); }
      showToast({ type: "success", py: "Bǎocún le", en: next ? "Saved. The video is in Community." : "Saved. The video is only on your profile." });
      router.refresh();
    });
  }

  return (
    <>
      <SwitchRow label={{ py: "Yě zài shèqū xiǎnshì", en: "Also show this video in Community" }} on={on} disabled={pending} onChange={change} />
      <ErrorBox message={error} />
    </>
  );
}

// The button "Change thumbnail" on My videos.
export function ChangeThumbnailButton({ videoId, seconds }: { videoId: string; seconds: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [picture, setPicture] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (!picture) return setError("Please choose a picture first.");
    setError("");
    start(async () => {
      const result = await orNetworkError(setThumbnailAction(videoId, picture));
      if (!result.ok) return setError(result.error);
      setOpen(false);
      showToast({ type: "success", py: "Bǎocún le", en: "Saved. The new picture is shown now." });
      router.refresh();
    });
  }

  return (
    <>
      <button type="button" className="button" onClick={() => { setPicture(null); setError(""); setOpen(true); }}><PictureIcon size={16} aria-hidden="true" /><Bi label={CHANGE} reportable={false} /></button>
      {open && (
        <Dialog title={CHANGE} onClose={() => setOpen(false)} busy={pending}>
          <form onSubmit={save}>
            <ThumbnailPicker address={`/api/teaching-video/${videoId}`} seconds={seconds} picture={picture} onChange={setPicture} />
            <ErrorBox message={error} />
            <DialogButtons pending={pending} label={T.save} onCancel={() => setOpen(false)} />
          </form>
        </Dialog>
      )}
    </>
  );
}
