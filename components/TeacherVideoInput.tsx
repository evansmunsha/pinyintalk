"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Circle, Square, Upload } from "lucide-react";
import { upload } from "@vercel/blob/client";
import { Bi } from "@/components/Bi";

const MAX_SECONDS = 120;
const MAX_BYTES = 100 * 1024 * 1024;
const EXTENSIONS: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };

// Shows seconds as a clock, for example 0:45.
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

// Reads how long a video is. Some recorded files do not say it until the player jumps to the end.
function videoSeconds(file: Blob): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    const finish = (seconds: number) => { URL.revokeObjectURL(url); resolve(seconds); };
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      if (Number.isFinite(video.duration)) return finish(video.duration);
      video.ondurationchange = () => { if (Number.isFinite(video.duration)) finish(video.duration); };
      video.currentTime = 1e7;
    };
    video.onerror = () => { URL.revokeObjectURL(url); reject(new Error("This video cannot be opened. Please choose an MP4, WebM or MOV file.")); };
    video.src = url;
  });
}

// Records or chooses the private application video. The person watches it first. Only after a tap on
// "Use this video" it goes straight to the private store, so trying again does not use up the daily limit.
export function TeacherVideoInput({ userId, value, onChange, onBusy }: { userId: string; value: string | null; onChange: (path: string | null) => void; onBusy: (busy: boolean) => void }) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [percent, setPercent] = useState<number | null>(null);
  const [preview, setPreview] = useState<{ video: Blob; url: string } | null>(null);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const live = useRef<HTMLVideoElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Turns the camera off when the person leaves the page.
  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
    recorder.current?.stream.getTracks().forEach((track) => track.stop());
  }, []);
  // Frees the memory of an old preview.
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  // Checks a new video and shows it, so the person can watch it before sending.
  async function show(video: Blob) {
    setError("");
    if (!EXTENSIONS[video.type.split(";")[0]]) return setError("Please choose an MP4, WebM or MOV video.");
    if (video.size > MAX_BYTES) return setError("This video is too big. The limit is 100 MB.");
    try {
      if ((await videoSeconds(video)) > MAX_SECONDS + 2) return setError("This video is too long. The limit is 2 minutes.");
    } catch {
      return setError("This video cannot be opened. Please choose an MP4, WebM or MOV file.");
    }
    onChange(null);
    setPreview({ video, url: URL.createObjectURL(video) });
  }

  // Sends the watched video to the private store.
  async function send(video: Blob) {
    setError("");
    const type = video.type.split(";")[0];
    setPercent(0);
    onBusy(true);
    try {
      const result = await upload(`teacher-videos/${userId}/${crypto.randomUUID()}.${EXTENSIONS[type]}`, new Blob([video], { type }), {
        access: "private",
        handleUploadUrl: "/api/teacher/video",
        contentType: type,
        multipart: video.size > 20 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => setPercent(Math.round(percentage)),
      });
      onChange(result.pathname);
    } catch {
      setError("The video could not be sent. You can send 3 videos a day. Please check your internet and try again.");
    } finally {
      setPercent(null);
      onBusy(false);
    }
  }

  // Opens the camera and records. It stops by itself after two minutes.
  async function startRecording() {
    setError("");
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } } });
      const camera = stream;
      const mimeType = ["video/mp4", "video/webm"].find((type) => MediaRecorder.isTypeSupported(type));
      const next = new MediaRecorder(camera, { mimeType, videoBitsPerSecond: 2_000_000 });
      const chunks: Blob[] = [];
      next.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      next.onstop = () => {
        if (timer.current) clearInterval(timer.current);
        camera.getTracks().forEach((track) => track.stop());
        setRecording(false);
        if (chunks.length) void show(new Blob(chunks, { type: next.mimeType }));
      };
      recorder.current = next;
      next.start(1000);
      const started = Date.now();
      setSeconds(0);
      setPreview(null);
      onChange(null);
      setRecording(true);
      timer.current = setInterval(() => {
        const passed = Math.floor((Date.now() - started) / 1000);
        setSeconds(Math.min(passed, MAX_SECONDS));
        if (passed >= MAX_SECONDS && next.state === "recording") next.stop();
      }, 500);
      requestAnimationFrame(() => { if (live.current) live.current.srcObject = camera; });
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      setError("The camera could not be opened. Allow the camera and microphone in your browser, or choose a video file.");
    }
  }

  const busy = percent !== null;
  const hasVideo = Boolean(preview || value);
  return (
    <div className="form-field">
      <Bi label={{ py: "Shēnqǐng shìpín", en: "Your video" }} reportable={false} />
      <VideoInstructions />
      {recording && (
        <>
          <video ref={live} className="form-video" autoPlay muted playsInline />
          <Bi label={seconds < MAX_SECONDS / 2 ? { py: "Xiànzài shuō Zhōngwén", en: "Speak Chinese now" } : { py: "Xiànzài shuō Yīngwén", en: "Now say the same thing in English" }} reportable={false} />
          <p className="form-timer">{clock(seconds)} / {clock(MAX_SECONDS)}</p>
          <button type="button" className="button danger" onClick={() => recorder.current?.stop()}>
            <Square size={16} aria-hidden="true" />
            <Bi label={{ py: "Tíngzhǐ", en: "Stop" }} reportable={false} />
          </button>
        </>
      )}
      {!recording && preview && <video className="form-video" src={preview.url} controls playsInline />}
      {busy && <p role="status">Sending your video… {percent}%</p>}
      {!recording && !busy && (
        <>
          {value
            ? <div role="status"><Bi label={{ py: "Shìpín zhǔnbèi hǎo le", en: "Your video is ready. It goes to the admin with your application." }} reportable={false} /></div>
            : preview && <Bi label={{ py: "Xiān kàn yí biàn", en: "Watch it once. Then use it, or record again." }} reportable={false} />}
          <div className="form-actions">
            {preview && !value && (
              <button type="button" className="button primary" onClick={() => void send(preview.video)}><Check size={16} aria-hidden="true" /><Bi label={{ py: "Yòng zhège shìpín", en: "Use this video" }} reportable={false} /></button>
            )}
            <button type="button" className={`button${hasVideo ? "" : " primary"}`} onClick={startRecording}><Circle size={16} aria-hidden="true" /><Bi label={hasVideo ? { py: "Chóngxīn lùzhì", en: "Record again" } : { py: "Lùzhì shìpín", en: "Record a video" }} reportable={false} /></button>
            <button type="button" className="button" onClick={() => file.current?.click()}><Upload size={16} aria-hidden="true" /><Bi label={{ py: "Xuǎn shìpín", en: "Choose a video file" }} reportable={false} /></button>
          </div>
        </>
      )}
      <input ref={file} type="file" hidden accept="video/mp4,video/webm,video/quicktime" aria-label="Choose a video file" onChange={(event) => { const chosen = event.target.files?.[0]; event.target.value = ""; if (chosen) void show(chosen); }} />
      <p className="form-help">MP4, WebM or MOV, up to 2 minutes and 100 MB. You can send 3 videos a day.</p>
      {error && <p role="alert" className="form-error">{error}</p>}
    </div>
  );
}

// Tells the person what to say, why we ask, and how to make a good video.
function VideoInstructions() {
  return (
    <>
      <Bi label={{
        py: "Qǐng lù yí duàn shìpín. Yòng Zhōngwén shuōshuo nǐ de àihào huòzhě nǐ zuì xǐhuan de shíwù, dàyuē yì fēnzhōng. Ránhòu yòng Yīngwén zài shuō yí biàn, dàyuē yì fēnzhōng. Yígòng liǎng fēnzhōng.",
        en: "Please record yourself. Say something about your hobby or your favourite food in Chinese for about one minute. Then say the same thing in English for about one minute. Two minutes in total.",
      }} reportable={false} />
      <Bi label={{
        py: "Wèi shénme yào lù shìpín? Wǒmen xiǎng zhīdào nǐ shì yí gè zhēnshí de rén, huì shuō Pǔtōnghuà, yě néng yòng Yīngwén jiěshì. Wǒmen yě xiǎng tīngting nǐ de fāyīn. Bù xūyào wánměi. Qǐng búyào hàipà. Búyào shuō dìzhǐ, diànhuà děng sīrén xìnxī.",
        en: "Why do we ask this? We want to see that you are a real person who speaks Mandarin and can explain it in English, and to hear your pronunciation. You do not need to be perfect. Please do not be afraid. Do not share private details such as your address or phone number.",
      }} reportable={false} />
      <ul className="form-tips">
        <li><Bi label={{ py: "Zhǎo yí gè ānjìng, míngliàng de dìfang", en: "Sit in a quiet place with good light" }} reportable={false} /></li>
        <li><Bi label={{ py: "Ràng wǒmen kàn qīngchu nǐ de liǎn", en: "Show your face clearly" }} reportable={false} /></li>
        <li><Bi label={{ py: "Mànmàn shuō", en: "Speak slowly" }} reportable={false} /></li>
      </ul>
      <Bi label={{ py: "Zhǐyǒu guǎnlǐyuán néng kàn", en: "Only the admin can watch this video. It is never shown to learners." }} reportable={false} />
    </>
  );
}
