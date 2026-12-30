"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Captions, Play, Trash2 } from "lucide-react";
import { addWelcomeVideoAction, deleteWelcomeVideoAction, showWelcomeVideoAction } from "@/app/actions/welcome-videos";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ToneField } from "@/components/FormParts";
import { Help } from "@/components/Help";
import { SwitchRow } from "@/components/SwitchRow";
import { ThumbnailPicker } from "@/components/ThumbnailPicker";
import { VideoInput } from "@/components/VideoInput";
import { WelcomePlayer } from "@/components/WelcomeVideo";
import { orNetworkError } from "@/lib/safe-action";
import { TEACHING_VIDEO_MEGABYTES, TEACHING_VIDEO_SECONDS } from "@/lib/teaching-video-rules";
import { showToast } from "@/lib/toast";
import { T } from "@/lib/ui-text";
import { captionsProblem, WELCOME_PLACES, WELCOME_TITLE_MAX, type WelcomePlace, type WelcomeVideoItem } from "@/lib/welcome-video-rules";

const DELETE = { py: "Shānchú shìpín", en: "Delete video" };

// Adds a welcome video: the video, its picture, two titles, the place, and captions if there are some.
export function WelcomeVideoForm({ adminId }: { adminId: string }) {
  const router = useRouter();
  const [video, setVideo] = useState<{ path: string; seconds: number; file: Blob } | null>(null);
  const [thumb, setThumb] = useState<string | null>(null);
  const [titlePy, setTitlePy] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [place, setPlace] = useState<WelcomePlace>("landing");
  const [captions, setCaptions] = useState<{ name: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [round, setRound] = useState(0);
  const [pending, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);

  async function choose(chosen: File | undefined) {
    if (!chosen) return;
    setError("");
    const text = await chosen.text();
    const problem = captionsProblem(text);
    if (problem) return setError(problem);
    setCaptions({ name: chosen.name, text });
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (!video) return setError("Please add your video first.");
    setError("");
    start(async () => {
      const result = await orNetworkError(addWelcomeVideoAction({ path: video.path, seconds: video.seconds, titlePy, titleEn, place, thumb, captions: captions?.text ?? null }));
      if (!result.ok) return setError(result.error);
      setVideo(null);
      setThumb(null);
      setTitlePy("");
      setTitleEn("");
      setCaptions(null);
      setRound((count) => count + 1);
      showToast({ type: "success", py: "Bǎocún le", en: "Saved. Watch it once, then switch Show on." });
      router.refresh();
    });
  }

  return (
    <form className="card form-stack" onSubmit={save}>
      <h2><Bi label={{ py: "Jiā yí gè shìpín", en: "Add a video" }} reportable={false} /></h2>
      <VideoInput
        key={round}
        title={{ py: "Shìpín", en: "The video" }}
        folder={`welcome-videos/${adminId}/`}
        uploadUrl="/api/welcome-video/upload"
        maxSeconds={TEACHING_VIDEO_SECONDS}
        maxMegabytes={TEACHING_VIDEO_MEGABYTES}
        limitHelp={{ py: "Zuì cháng liǎng fēnzhōng. Yuè xiǎo yuè hǎo", en: `At most 2 minutes and ${TEACHING_VIDEO_MEGABYTES} MB. A small file saves internet for everybody: 10 MB is good.` }}
        value={video?.path ?? null}
        onChange={(path, info) => { setThumb(null); setVideo(path && info ? { path, seconds: info.seconds, file: info.video } : null); }}
        onBusy={setBusy}
      />
      {video && <ThumbnailPicker key={video.path} video={video.file} seconds={video.seconds} picture={thumb} onChange={setThumb} />}
      <ToneField label={{ py: "Pīnyīn biāotí", en: "Title in pinyin" }} value={titlePy} onChange={setTitlePy} min={3} max={WELCOME_TITLE_MAX} required />
      <ToneField label={{ py: "Yīngyǔ biāotí", en: "Title in English" }} value={titleEn} onChange={setTitleEn} min={3} max={WELCOME_TITLE_MAX} required />
      <fieldset className="form-field">
        <legend><Bi label={{ py: "Zài nǎlǐ xiǎnshì", en: "Where it shows" }} reportable={false} /></legend>
        <div className="form-choices">
          {(Object.keys(WELCOME_PLACES) as WelcomePlace[]).map((key) => (
            <label key={key} className="form-choice"><input type="radio" name="place" checked={place === key} onChange={() => setPlace(key)} /><Bi label={WELCOME_PLACES[key]} reportable={false} /></label>
          ))}
        </div>
      </fieldset>
      <div className="form-field">
        <button type="button" className="button self-start" onClick={() => file.current?.click()}><Captions size={18} aria-hidden="true" /><Bi label={captions ? { py: "Yǐjīng xuǎn le zìmù", en: `Captions: ${captions.name}` } : { py: "Jiā zìmù (kě xuǎn)", en: "Add captions (optional)" }} reportable={false} /></button>
        <input ref={file} type="file" hidden accept=".vtt,text/vtt" aria-label="Choose a caption file" onChange={(event) => { const chosen = event.target.files?.[0]; event.target.value = ""; void choose(chosen); }} />
        <Help label={{ py: "Yí gè WebVTT wénjiàn: shàngmiàn pīnyīn, xiàmiàn Yīngyǔ", en: "A WebVTT file (.vtt). Each caption has two lines: pinyin, then English." }} />
      </div>
      <ErrorBox message={error} />
      <button type="submit" className="button primary" disabled={pending || busy}><Bi label={pending ? { py: "Zhèngzài bǎocún", en: "Saving…" } : T.save} reportable={false} /></button>
    </form>
  );
}

// Watch, show or hide, and delete one welcome video.
export function WelcomeVideoTools({ video, shown }: { video: WelcomeVideoItem; shown: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(shown);
  const [playing, setPlaying] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function run(action: () => ReturnType<typeof deleteWelcomeVideoAction>, onFail?: () => void) {
    setError("");
    start(async () => {
      const result = await orNetworkError(action());
      if (!result.ok) { onFail?.(); return setError(result.error); }
      showToast({ type: "success", py: "Wánchéng le", en: "Done" });
      router.refresh();
    });
  }

  return (
    <>
      <SwitchRow label={{ py: "Xiǎnshì", en: "Show" }} on={on} disabled={pending} onChange={(next) => { setOn(next); run(() => showWelcomeVideoAction(video.id, next), () => setOn(!next)); }} />
      <div className="form-actions">
        <button type="button" className="button" onClick={() => setPlaying(true)}><Play size={18} aria-hidden="true" /><Bi label={{ py: "Kàn shìpín", en: "Watch" }} reportable={false} /></button>
        <button type="button" className="button danger" disabled={pending} onClick={() => setAsking(true)}><Trash2 size={18} aria-hidden="true" /><Bi label={DELETE} reportable={false} /></button>
      </div>
      <ErrorBox message={error} />
      {playing && <WelcomePlayer video={video} onClose={() => setPlaying(false)} />}
      {asking && <ConfirmDialog title={DELETE} message={{ py: "Shìpín huì yǒngyuǎn shānchú", en: "The video, its picture and its captions are deleted for good." }} confirmLabel={T.delete} danger onCancel={() => setAsking(false)} onConfirm={() => { setAsking(false); run(() => deleteWelcomeVideoAction(video.id)); }} />}
    </>
  );
}
