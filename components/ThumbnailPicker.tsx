"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ImageUp } from "lucide-react";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { makeThumbnail, thumbnailFromFile } from "@/lib/thumbnail";

// Chooses the picture of a video: move the slider to a good moment, or take a picture from the phone.
// Without a choice, the moment after about one second is used. The picture is made on the phone.
export function ThumbnailPicker({ video, address, seconds, picture, onChange }: {
  /** The video file that was just chosen or recorded. */
  video?: Blob;
  /** Or the address of a video that is posted already. */
  address?: string;
  seconds: number;
  /** The chosen picture. */
  picture: string | null;
  onChange: (picture: string | null) => void;
}) {
  const player = useRef<HTMLVideoElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [place, setPlace] = useState(Math.min(1, seconds / 2));
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState(false);
  const first = useRef(true);
  const save = useRef(onChange);
  const sliderId = useId();
  useEffect(() => { save.current = onChange; });

  // Opens the video, without sound. After about ten seconds without a picture, it tells the person what to do.
  useEffect(() => {
    const element = player.current;
    if (!element) return;
    const url = video ? URL.createObjectURL(video) : address;
    if (!url) return;
    first.current = true;
    element.src = url;
    element.load();
    const late = setTimeout(() => { if (element.readyState < 2) setProblem(true); }, 10_000);
    return () => {
      clearTimeout(late);
      element.removeAttribute("src");
      element.load();
      if (video) URL.revokeObjectURL(url);
    };
  }, [video, address]);

  async function take() {
    try {
      if (!player.current) return;
      save.current(await makeThumbnail(player.current));
      setProblem(false);
    } catch {
      setProblem(true);
    }
  }

  // The first time the video stands still at one second, that moment becomes the picture by itself.
  function arrived() {
    setReady(true);
    if (!first.current) return;
    first.current = false;
    if (video) void take();
  }

  return (
    <div className="form-field">
      <Bi label={{ py: "Shìpín de fēngmiàn", en: "The picture of your video" }} reportable={false} />
      <Help label={{ py: "Yídòng huátiáo, zhǎo yí gè hǎo de huàmiàn", en: "Move the slider to a good moment." }} />
      <video ref={player} className="form-video" muted playsInline preload="auto" crossOrigin={address ? "anonymous" : undefined}
        onLoadedData={(event) => { event.currentTarget.currentTime = place; }} onSeeked={arrived} onError={() => { if (player.current?.getAttribute("src")) setProblem(true); }} />
      {ready && (
        <>
          <label htmlFor={sliderId} className="sr-only">Moment of the video</label>
          <input id={sliderId} type="range" className="thumb-slider" min={0} max={Math.max(0.1, seconds - 0.1)} step={0.1} value={place}
            onChange={(event) => { const next = Number(event.target.value); setPlace(next); if (player.current) player.current.currentTime = next; }} />
        </>
      )}
      <div className="form-actions">
        {ready && <button type="button" className="button" onClick={() => void take()}><Check size={16} aria-hidden="true" /><Bi label={{ py: "Yòng zhège huàmiàn", en: "Use this picture" }} reportable={false} /></button>}
        <button type="button" className="button" onClick={() => file.current?.click()}><ImageUp size={16} aria-hidden="true" /><Bi label={{ py: "Yòng wǒ zìjǐ de túpiàn", en: "Upload my own picture" }} reportable={false} /></button>
      </div>
      <input ref={file} type="file" hidden accept="image/*" aria-label="Choose a picture" onChange={(event) => {
        const chosen = event.target.files?.[0];
        event.target.value = "";
        if (chosen) thumbnailFromFile(chosen).then((made) => { onChange(made); setProblem(false); }, () => setProblem(true));
      }} />
      {picture && (
        <div className="thumb-chosen" role="status">
          {/* eslint-disable-next-line @next/next/no-img-element -- made on this phone a moment ago */}
          <img src={picture} alt="The chosen picture" />
          <Bi label={{ py: "Zhè shì nǐ de fēngmiàn", en: "This is your picture" }} reportable={false} />
        </div>
      )}
      {problem && <Help label={{ py: "Shǒujī zuò bu liǎo túpiàn, qǐng xuǎn yì zhāng zhàopiàn", en: "Your phone could not make the picture. Upload your own, or go on without one." }} />}
    </div>
  );
}
