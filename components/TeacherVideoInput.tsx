"use client";

import { useEffect, useRef, useState } from "react";
import { Circle, Square, Trash2, Upload } from "lucide-react";
import { upload } from "@vercel/blob/client";
import { Bi } from "@/components/Bi";

const MAX_SECONDS = 120;
const MAX_BYTES = 100 * 1024 * 1024;
const EXTENSIONS: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };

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

// Records or chooses the short introduction video, then sends it straight to the private store.
export function TeacherVideoInput({ userId, value, onChange, onBusy }: { userId: string; value: string | null; onChange: (path: string | null) => void; onBusy: (busy: boolean) => void }) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [percent, setPercent] = useState<number | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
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
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function send(video: Blob) {
    setError("");
    const type = video.type.split(";")[0];
    const extension = EXTENSIONS[type];
    if (!extension) return setError("Please choose an MP4, WebM or MOV video.");
    if (video.size > MAX_BYTES) return setError("This video is too big. The limit is 100 MB.");
    setPercent(0);
    onBusy(true);
    try {
      if ((await videoSeconds(video)) > MAX_SECONDS + 2) throw new Error("This video is too long. The limit is 2 minutes.");
      const result = await upload(`teacher-videos/${userId}/${crypto.randomUUID()}.${extension}`, new Blob([video], { type }), {
        access: "private",
        handleUploadUrl: "/api/teacher/video",
        contentType: type,
        multipart: video.size > 20 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => setPercent(Math.round(percentage)),
      });
      setPreview(URL.createObjectURL(video));
      onChange(result.pathname);
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : "";
      setError(message.startsWith("This video") ? message : "The video could not be sent. You can upload 3 videos a day. Please try again later.");
    } finally {
      setPercent(null);
      onBusy(false);
    }
  }

  async function startRecording() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } } });
      const mimeType = ["video/mp4", "video/webm"].find((type) => MediaRecorder.isTypeSupported(type));
      const next = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_000_000 });
      const chunks: Blob[] = [];
      next.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      next.onstop = () => {
        if (timer.current) clearInterval(timer.current);
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        if (chunks.length) void send(new Blob(chunks, { type: next.mimeType }));
      };
      recorder.current = next;
      next.start(1000);
      const started = Date.now();
      setSeconds(0);
      setRecording(true);
      timer.current = setInterval(() => {
        const passed = Math.floor((Date.now() - started) / 1000);
        setSeconds(passed);
        if (passed >= MAX_SECONDS && next.state === "recording") next.stop();
      }, 500);
      requestAnimationFrame(() => { if (live.current) live.current.srcObject = stream; });
    } catch {
      setError("The camera could not be opened. Allow the camera and microphone in your browser, or choose a video file.");
    }
  }

  const busy = percent !== null;
  return (
    <div className="form-field">
      <Bi label={{ py: "Jièshào shìpín", en: "Introduction video, up to 2 minutes" }} reportable={false} />
      <p className="form-help">Say hello in Mandarin, tell learners who you are, and how you teach. MP4, WebM or MOV, up to 100 MB. Only signed in people can watch it.</p>
      {recording && (
        <>
          <video ref={live} className="form-video" autoPlay muted playsInline />
          <button type="button" className="button danger" onClick={() => recorder.current?.stop()}>
            <Square size={16} aria-hidden="true" />
            <Bi label={{ py: "Tíngzhǐ", en: `Stop (${seconds} of ${MAX_SECONDS} seconds)` }} reportable={false} />
          </button>
        </>
      )}
      {busy && <p role="status">Sending your video… {percent}%</p>}
      {!recording && !busy && (
        <>
          {value && (preview
            ? <video className="form-video" src={preview} controls playsInline />
            : <p className="form-help">You already have a video. Choose a new one to replace it.</p>)}
          <div className="form-actions">
            <button type="button" className="button" onClick={startRecording}><Circle size={16} aria-hidden="true" /><Bi label={{ py: "Lùzhì", en: "Record" }} reportable={false} /></button>
            <button type="button" className="button" onClick={() => file.current?.click()}><Upload size={16} aria-hidden="true" /><Bi label={{ py: "Xuǎn shìpín", en: "Choose video" }} reportable={false} /></button>
            {value && (
              <button type="button" className="app-icon-button app-icon-button--boxed" aria-label="Remove video" onClick={() => { setPreview(null); onChange(null); }}>
                <Trash2 size={18} aria-hidden="true" />
              </button>
            )}
          </div>
        </>
      )}
      <input ref={file} type="file" hidden accept="video/mp4,video/webm,video/quicktime" aria-label="Choose video" onChange={(event) => { const chosen = event.target.files?.[0]; event.target.value = ""; if (chosen) void send(chosen); }} />
      {error && <p role="alert" className="form-error">{error}</p>}
    </div>
  );
}
