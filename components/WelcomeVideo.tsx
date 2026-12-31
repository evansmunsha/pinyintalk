"use client";

import { useState } from "react";
import { EyeOff, Play, Video, X } from "lucide-react";
import { hideWelcomeVideoAction } from "@/app/actions/welcome-videos";
import { Bi, ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { Help } from "@/components/Help";
import { orNetworkError } from "@/lib/safe-action";
import type { Label } from "@/lib/ui-text";
import { MADE_WITH_AI, type WelcomeVideoItem } from "@/lib/welcome-video-rules";

// The one small player for the videos of the owner. It opens after a tap, and only then the video is downloaded.
export function WelcomePlayer({ video, onClose, onEnd }: { video: WelcomeVideoItem; onClose: () => void; /** The person watched it to the end. */ onEnd?: () => void }) {
  const [failed, setFailed] = useState(false);
  return (
    <Dialog title={video.title} onClose={onClose} centered>
      <div className="welcome-player thin-scroll">
        {failed ? <ErrorBox message="The video could not be played. Please try again later." /> : (
          <video src={`/api/welcome-video/${video.id}`} poster={video.thumb ?? undefined} controls autoPlay playsInline preload="none" disablePictureInPicture controlsList="nodownload noremoteplayback" onError={() => setFailed(true)} onEnded={onEnd}>
            {video.captions && <track kind="captions" srcLang="zh-Latn" label="Pinyin, English" src={`/api/welcome-video/${video.id}/captions`} default />}
          </video>
        )}
        <Help label={MADE_WITH_AI} />
      </div>
      <button type="button" className="button" onClick={onClose}><X size={18} aria-hidden="true" /><Bi label={{ py: "Tiàoguò", en: "Skip and close" }} align="center" reportable={false} /></button>
    </Dialog>
  );
}

// The small button on the first page: "Watch why I built this".
export function WelcomeVideoButton({ video }: { video: WelcomeVideoItem }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="button welcome-button" onClick={() => setOpen(true)}><Video size={18} aria-hidden="true" /><Bi label={{ py: "Kànkan wǒ wèishénme zuò zhège", en: "Watch why I built this" }} reportable={false} /></button>
      {open && <WelcomePlayer video={video} onClose={() => setOpen(false)} />}
    </>
  );
}

// Hides a video for this person for good, on every device. After a problem the card comes back with a line that says why.
function useHide(video: WelcomeVideoItem) {
  const [hidden, setHidden] = useState(false);
  const [error, setError] = useState("");
  async function hide() {
    setError("");
    setHidden(true);
    const result = await orNetworkError(hideWelcomeVideoAction(video.id));
    if (result.ok) return;
    setHidden(false);
    setError(result.error);
  }
  return { hidden, error, hide };
}

const HideButton = ({ onClick }: { onClick: () => void }) => <button type="button" className="app-icon-button" aria-label="Hide this video for good" title="Hide" onClick={onClick}><EyeOff size={18} aria-hidden="true" /></button>;

// The one small "Watch" card for all places, except between the posts of the Community: Start here on Home, the welcome page, Mei, Say it,
// Review and the little flag in Settings. A page draws it only when it has a video, so there is never an empty card.
// It goes away for good after Hide, or after the video was watched to the end once.
export function WatchCard({ video, label = { py: "Kàn yí gè duǎn shìpín", en: "Watch a short video" } }: { video: WelcomeVideoItem; /** The quiet line above the title. */ label?: Label }) {
  const [open, setOpen] = useState(false);
  const [ended, setEnded] = useState(false);
  const { hidden, error, hide } = useHide(video);
  if (hidden) return null;

  function close() {
    setOpen(false);
    if (ended) void hide();
  }

  return (
    <section className="card watch-card" aria-label={`Video: ${video.title.en}`}>
      <button type="button" className="watch-card-play" onClick={() => setOpen(true)}>
        <span className="watch-card-icon">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small private picture */}
          {video.thumb && <img src={video.thumb} alt="" loading="lazy" />}
          <Play size={20} fill="currentColor" aria-hidden="true" />
        </span>
        <span className="watch-card-words">
          <span className="say-small"><Bi label={{ py: label.py, en: `${label.en}, ${video.length}` }} reportable={false} /></span>
          <Bi label={video.title} reportable={false} />
        </span>
      </button>
      <HideButton onClick={() => void hide()} />
      <ErrorBox message={error} />
      {open && <WelcomePlayer video={video} onClose={close} onEnd={() => setEnded(true)} />}
    </section>
  );
}

// A video of the owner between the posts of the Community. It is not a post: no likes, no comments, no menu.
export function WelcomeVideoCard({ video }: { video: WelcomeVideoItem }) {
  const [open, setOpen] = useState(false);
  const { hidden, error, hide } = useHide(video);
  if (hidden) return null;

  return (
    <article className="post-card" aria-label={`Video: ${video.title.en}`}>
      <div className="post-card-body">
        <div className="post-card-head">
          <Bi label={video.title} reportable={false} />
          <HideButton onClick={() => void hide()} />
        </div>
        <button type="button" className="video-wide welcome-card-play" aria-label={`Play: ${video.title.en}`} onClick={() => setOpen(true)}>
          <span className="video-preview">
            {/* eslint-disable-next-line @next/next/no-img-element -- a small private picture */}
            {video.thumb && <img src={video.thumb} alt="" loading="lazy" />}
            <span className="video-preview-play" aria-hidden="true"><Play size={18} fill="currentColor" /></span>
            <span className="video-preview-length">{video.length}</span>
          </span>
        </button>
        <Help label={MADE_WITH_AI} />
        <ErrorBox message={error} />
      </div>
      {open && <WelcomePlayer video={video} onClose={() => setOpen(false)} />}
    </article>
  );
}
