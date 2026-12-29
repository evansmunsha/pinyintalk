"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { postTeachingVideoAction } from "@/app/actions/teaching-videos";
import { Bi, ErrorBox } from "@/components/Bi";
import { ToneField } from "@/components/FormParts";
import { Help } from "@/components/Help";
import { SwitchRow } from "@/components/SwitchRow";
import { ThumbnailPicker } from "@/components/ThumbnailPicker";
import { VideoInput } from "@/components/VideoInput";
import { orNetworkError } from "@/lib/safe-action";
import { DESCRIPTION_MAX, TEACHING_VIDEO_MEGABYTES, TEACHING_VIDEO_SECONDS, TITLE_MAX } from "@/lib/teaching-video-rules";
import { showToast } from "@/lib/toast";
import { HELP } from "@/lib/ui-text";

// The form for a new teaching video: record or choose it, watch it, choose its picture, then give it a title and post it.
export function TeachingVideoForm({ userId }: { userId: string }) {
  const router = useRouter();
  const [video, setVideo] = useState<{ path: string; seconds: number; file: Blob } | null>(null);
  const [thumb, setThumb] = useState<string | null>(null);
  const [inCommunity, setInCommunity] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoBusy, setVideoBusy] = useState(false);
  const [error, setError] = useState("");
  const [round, setRound] = useState(0);
  const [pending, start] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!video) return setError("Please add your video first.");
    setError("");
    start(async () => {
      const result = await orNetworkError(postTeachingVideoAction({ path: video.path, seconds: video.seconds, title, description, inCommunity, thumb }));
      if (!result.ok) return setError(result.error);
      setVideo(null);
      setThumb(null);
      setInCommunity(true);
      setTitle("");
      setDescription("");
      // A new key makes an empty video part.
      setRound((count) => count + 1);
      showToast({ type: "success", py: "Yǐ fābiǎo", en: "Your video is posted. Learners can see it now." });
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="card form-stack">
      <h2><Bi label={{ py: "Fābiǎo xīn shìpín", en: "Post a new video" }} reportable={false} /></h2>
      <VideoInput
        key={round}
        title={{ py: "Nǐ de shìpín", en: "Your video" }}
        folder={`teaching-videos/${userId}/`}
        uploadUrl="/api/teaching-video/upload"
        maxSeconds={TEACHING_VIDEO_SECONDS}
        maxMegabytes={TEACHING_VIDEO_MEGABYTES}
        limitHelp={HELP.teachingVideoLimit}
        value={video?.path ?? null}
        onChange={(path, info) => { setThumb(null); setVideo(path && info ? { path, seconds: info.seconds, file: info.video } : null); }}
        onBusy={setVideoBusy}
      />
      {video && <ThumbnailPicker key={video.path} video={video.file} seconds={video.seconds} picture={thumb} onChange={setThumb} />}
      <ToneField label={{ py: "Biāotí", en: "Title" }} value={title} onChange={setTitle} min={3} max={TITLE_MAX} required help={{ py: "Lìrú: Zěnme shuō “nǐ hǎo”", en: "Example: How to say nǐ hǎo" }} />
      <ToneField label={{ py: "Jièshào (kě xuǎn)", en: "Description (optional)" }} value={description} onChange={setDescription} max={DESCRIPTION_MAX} rows={3} counter />
      <div className="form-field">
        <SwitchRow label={{ py: "Yě zài shèqū xiǎnshì", en: "Also show this video in Community" }} on={inCommunity} disabled={pending} onChange={setInCommunity} />
        <Help label={{ py: "Guāndiào yǐhòu, tā zhǐ zài nǐ de zīliào shàng", en: "Off: people find it only on your profile. You can change it later." }} />
      </div>
      <ErrorBox message={error} />
      <button type="submit" className="button primary" disabled={pending || videoBusy}><Bi label={pending ? { py: "Zhèngzài fābiǎo…", en: "Posting…" } : { py: "Fābiǎo shìpín", en: "Post video" }} reportable={false} /></button>
    </form>
  );
}
