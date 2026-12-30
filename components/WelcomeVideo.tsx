"use client";

import { useState } from "react";
import { EyeOff, Play, Video, X } from "lucide-react";
import { hideWelcomeVideoAction } from "@/app/actions/welcome-videos";
import { Bi, ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { Help } from "@/components/Help";
import { orNetworkError } from "@/lib/safe-action";
import { MADE_WITH_AI, type WelcomeVideoItem } from "@/lib/welcome-video-rules";

// The one small player for the videos of the owner. It opens after a tap, and only then the video is downloaded.
export function WelcomePlayer({ video, onClose }: { video: WelcomeVideoItem; onClose: () => void }) {
  const [failed, setFailed] = useState(false);
  return (
    <Dialog title={video.title} onClose={onClose} centered>
      <div className="welcome-player thin-scroll">
        {failed ? <ErrorBox message="The video could not be played. Please try again later." /> : (
          <video src={`/api/welcome-video/${video.id}`} poster={video.thumb ?? undefined} controls autoPlay playsInline preload="none" disablePictureInPicture controlsList="nodownload noremoteplayback" onError={() => setFailed(true)}>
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

// A video of the owner between the posts of the Community. It is not a post: no likes, no comments, no menu.
// "Hide" takes it away for good, on every device of this person.
export function WelcomeVideoCard({ video }: { video: WelcomeVideoItem }) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [error, setError] = useState("");
  if (hidden) return null;

  async function hide() {
    setHidden(true);
    const result = await orNetworkError(hideWelcomeVideoAction(video.id));
    if (result.ok) return;
    setHidden(false);
    setError(result.error);
  }

  return (
    <article className="post-card" aria-label={`Video: ${video.title.en}`}>
      <div className="post-card-body">
        <div className="post-card-head">
          <Bi label={video.title} reportable={false} />
          <button type="button" className="app-icon-button" aria-label="Hide this video for good" title="Hide" onClick={() => void hide()}><EyeOff size={18} aria-hidden="true" /></button>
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
