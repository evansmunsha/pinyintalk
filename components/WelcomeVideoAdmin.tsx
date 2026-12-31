"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type Dispatch, type SetStateAction } from "react";
import { Captions, ChevronDown, CircleCheck, CircleDashed, CircleMinus, Clock, Play, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { addWelcomeVideoAction, deleteWelcomeVideoAction, showWelcomeVideoAction } from "@/app/actions/welcome-videos";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ToneField } from "@/components/FormParts";
import { Help } from "@/components/Help";
import { ThumbnailPicker } from "@/components/ThumbnailPicker";
import { VideoInput } from "@/components/VideoInput";
import { WelcomePlayer } from "@/components/WelcomeVideo";
import { orNetworkError } from "@/lib/safe-action";
import { TEACHING_VIDEO_MEGABYTES, TEACHING_VIDEO_SECONDS } from "@/lib/teaching-video-rules";
import { showToast } from "@/lib/toast";
import { T, type Label } from "@/lib/ui-text";
import { captionsProblem, placeOf, WELCOME_PLACE_KEYS, WELCOME_PLACES, WELCOME_TITLE_MAX, type WelcomePlace, type WelcomeVideoItem } from "@/lib/welcome-video-rules";

// The page "Welcome videos" of the Admin room, from top to bottom: the three steps, all places, the form, and the videos.
// The names of the places are written only in lib/welcome-video-rules.ts, and shown only in the menu of the form and in "All places".

const DELETE = { py: "Shānchú shìpín", en: "Delete video" };
const BIG_FILE = 15 * 1024 * 1024;

export type RoomVideo = { item: WelcomeVideoItem; place: string; bytes: number; shown: boolean };

type Draft = {
  place: WelcomePlace | "";
  /** The admin said yes to "Replace it?". */
  replace: boolean;
  video: { path: string; seconds: number; file: Blob } | null;
  thumb: string | null;
  titlePy: string;
  titleEn: string;
  captions: { name: string; text: string } | null;
};
const EMPTY: Draft = { place: "", replace: false, video: null, thumb: null, titlePy: "", titleEn: "", captions: null };
const titlesDone = (draft: Draft) => draft.titlePy.trim().length >= 3 && draft.titleEn.trim().length >= 3;

export function WelcomeVideoRoom({ adminId, videos }: { adminId: string; videos: RoomVideo[] }) {
  // What is open is remembered only while this page is open.
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [asked, setAsked] = useState<WelcomePlace | null>(null);
  const form = useRef<HTMLDivElement>(null);

  // The video of a place: the one that is on, and else the newest.
  const videoOf = (place: WelcomePlace) => {
    const here = videos.filter((video) => placeOf(video.place) === place);
    return here.find((video) => video.shown) ?? here[0];
  };

  const toggle = (id: string) => setOpen((now) => { const next = new Set(now); if (!next.delete(id)) next.add(id); return next; });

  function choosePlace(place: WelcomePlace | "") {
    setDraft((now) => {
      // The suggested title is written only when the box is empty or still holds the suggestion of another place.
      const old = now.place ? WELCOME_PLACES[now.place].title : null;
      const next = place ? WELCOME_PLACES[place].title : null;
      return {
        ...now, place, replace: false,
        titlePy: !now.titlePy.trim() || now.titlePy === old?.py ? next?.py ?? "" : now.titlePy,
        titleEn: !now.titleEn.trim() || now.titleEn === old?.en ? next?.en ?? "" : now.titleEn,
      };
    });
    if (place && videoOf(place)) setAsked(place);
  }

  function openPlace(place: WelcomePlace) {
    const video = videoOf(place);
    if (video) {
      setOpen((now) => new Set(now).add(video.item.id));
      requestAnimationFrame(() => document.getElementById(`video-${video.item.id}`)?.scrollIntoView({ block: "start" }));
      return;
    }
    startForm(place);
  }

  function startForm(place: WelcomePlace) {
    setFormOpen(true);
    choosePlace(place);
    requestAnimationFrame(() => form.current?.scrollIntoView({ block: "start" }));
  }

  // While the form is open the steps follow the form. Else they tell about the newest video.
  const done = formOpen ? [draft.place !== "", draft.video !== null && titlesDone(draft), false] : [videos.length > 0, videos.length > 0, Boolean(videos[0]?.shown)];

  return (
    <>
      <Steps done={done} />
      <section className="card form-stack" aria-labelledby="all-places">
        <h2 id="all-places"><Bi label={{ py: "Suǒyǒu de dìfang", en: "All places" }} reportable={false} /></h2>
        <ul className="place-list">
          {WELCOME_PLACE_KEYS.map((key) => <PlaceLine key={key} place={key} video={videoOf(key)} onOpen={() => openPlace(key)} />)}
        </ul>
      </section>

      <div ref={form} className="welcome-anchor">
        {formOpen
          ? <WelcomeVideoForm adminId={adminId} draft={draft} setDraft={setDraft} onPlace={choosePlace} now={draft.place ? videoOf(draft.place) : undefined} onClose={() => setFormOpen(false)} onSaved={() => { setDraft(EMPTY); setFormOpen(false); }} />
          : <button type="button" className="button primary" aria-expanded={false} onClick={() => setFormOpen(true)}><Plus size={18} aria-hidden="true" /><Bi label={{ py: "Jiā yí gè shìpín", en: "Add a video" }} reportable={false} /></button>}
      </div>

      <section className="form-stack" aria-labelledby="your-videos">
        <h2 id="your-videos"><Bi label={{ py: "Nǐ de shìpín", en: "Your videos" }} reportable={false} /></h2>
        {videos.length === 0 && <p className="card"><Bi label={{ py: "Hái méiyǒu shìpín. Diǎn “Jiā yí gè shìpín”", en: "No videos yet. Tap “Add a video” to start." }} reportable={false} /></p>}
        {videos.map((video) => <VideoLine key={video.item.id} video={video} open={open.has(video.item.id)} onToggle={() => toggle(video.item.id)} onReplace={() => startForm(placeOf(video.place))} />)}
      </section>

      {asked && (
        <ConfirmDialog
          title={{ py: "Zhèlǐ yǐjīng yǒu shìpín", en: "This place already has a video" }}
          message={{ py: "Yào huàn shìpín ma? Jiù de liú zài xiàmiàn", en: "This place already has a video. Replace it? The old one stays in the list, switched off." }}
          confirmLabel={{ py: "Huàn shìpín", en: "Replace" }}
          onCancel={() => { setAsked(null); choosePlace(""); }}
          onConfirm={() => { setAsked(null); setDraft((now) => ({ ...now, replace: true })); }}
        />
      )}
    </>
  );
}

const STEPS: Label[] = [
  { py: "Xuǎn yí gè dìfang", en: "Choose where the video goes." },
  { py: "Shàngchuán shìpín, xiě biāotí", en: "Upload the video and add titles." },
  { py: "Dǎkāi shìpín", en: "Turn it on." },
];

function Steps({ done }: { done: boolean[] }) {
  return (
    <ol className="card welcome-steps" aria-label="What to do">
      {STEPS.map((step, index) => (
        <li key={step.en} data-done={done[index] || undefined}>
          {done[index] ? <CircleCheck size={22} aria-label="Done" /> : <span className="welcome-step-number" aria-hidden="true">{index + 1}</span>}
          <Bi label={step} reportable={false} />
        </li>
      ))}
    </ol>
  );
}

const STATUS = {
  on: { icon: CircleCheck, label: { py: "Shìpín kāi zhe", en: "Video on" } },
  off: { icon: CircleMinus, label: { py: "Shìpín guān zhe", en: "Video off" } },
  empty: { icon: CircleDashed, label: { py: "Kòng de", en: "Empty" } },
  waiting: { icon: Clock, label: { py: "Bǎocún le, dìfang hái méi zuò hǎo", en: "Saved, place not built" } },
} as const;

// One line of "All places". A tap opens the video, or the form when the place is empty.
function PlaceLine({ place, video, onOpen }: { place: WelcomePlace; video?: RoomVideo; onOpen: () => void }) {
  const status = !video ? "empty" : !WELCOME_PLACES[place].built ? "waiting" : video.shown ? "on" : "off";
  const Icon = STATUS[status].icon;
  return (
    <li>
      <button type="button" className="place-line" onClick={onOpen}>
        <Icon size={20} aria-hidden="true" className="place-icon" data-status={status} />
        <span className="place-words">
          <Bi label={WELCOME_PLACES[place].name} reportable={false} />
          {video && <small className="place-title">{video.item.title.py} · {video.item.title.en}</small>}
        </span>
        <span className="say-small place-status"><Bi label={STATUS[status].label} align="end" reportable={false} /></span>
      </button>
    </li>
  );
}

type Field = "place" | "video" | "titles" | "captions" | "save";
// Puts a message of the server beside the field it is about.
const fieldOf = (message: string): Field => (/place/i.test(message) ? "place" : /title|pinyin/i.test(message) ? "titles" : /caption/i.test(message) ? "captions" : /video could not be found|add your video/i.test(message) ? "video" : "save");

// Each part shows only after the one before it is ready: the place, the file, the titles, the captions, and Save.
function WelcomeVideoForm({ adminId, draft, setDraft, onPlace, now, onClose, onSaved }: {
  adminId: string;
  draft: Draft;
  setDraft: Dispatch<SetStateAction<Draft>>;
  onPlace: (place: WelcomePlace | "") => void;
  /** The video the chosen place has now. */
  now?: RoomVideo;
  onClose: () => void;
  onSaved: () => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ field: Field; message: string } | null>(null);
  const [pending, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);
  const place = draft.place ? WELCOME_PLACES[draft.place] : null;
  const change = (part: Partial<Draft>) => { setError(null); setDraft((old) => ({ ...old, ...part })); };
  const problem = (field: Field) => <ErrorBox message={error?.field === field ? error.message : ""} />;

  async function chooseCaptions(chosen: File | undefined) {
    if (!chosen) return;
    const text = await chosen.text();
    const wrong = captionsProblem(text);
    if (wrong) return setError({ field: "captions", message: wrong });
    change({ captions: { name: chosen.name, text } });
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    const { video } = draft;
    if (!video || !place) return;
    setError(null);
    start(async () => {
      const result = await orNetworkError(addWelcomeVideoAction({ path: video.path, seconds: video.seconds, titlePy: draft.titlePy, titleEn: draft.titleEn, place: draft.place, replace: draft.replace, thumb: draft.thumb, captions: draft.captions?.text ?? null }));
      if (!result.ok) return setError({ field: fieldOf(result.error), message: result.error });
      showToast({ type: "success", py: "Bǎocún le", en: place.built ? "Saved. Now switch it on." : "Saved, not shown yet because the place is not built." });
      onSaved();
      router.refresh();
    });
  }

  return (
    <form className="card form-stack" onSubmit={save}>
      <div className="welcome-form-head">
        <h2><Bi label={{ py: "Jiā yí gè shìpín", en: "Add a video" }} reportable={false} /></h2>
        <button type="button" className="app-icon-button" aria-label="Close the form" title="Close" disabled={busy || pending} onClick={onClose}><X size={20} aria-hidden="true" /></button>
      </div>

      <div className="form-field">
        <label htmlFor="welcome-place"><Bi label={{ py: "Zhège shìpín fàng zài nǎlǐ?", en: "Where does this video go?" }} reportable={false} /></label>
        <select id="welcome-place" required value={draft.place} disabled={busy || pending} onChange={(event) => { setError(null); onPlace(event.target.value as WelcomePlace | ""); }}>
          <option value="">Xuǎn yí gè · Choose one</option>
          {WELCOME_PLACE_KEYS.map((key, index) => <option key={key} value={key}>{index + 1}. {WELCOME_PLACES[key].name.py} · {WELCOME_PLACES[key].name.en} ({WELCOME_PLACES[key].built ? "ready" : "coming soon"})</option>)}
        </select>
        {place && <Help label={place.where} />}
        {place && !place.built && <Help label={{ py: "Zhège dìfang hái méi zuò hǎo", en: "Coming soon. You can save a video now. It shows by itself when the place is built." }} />}
        {now && <Help label={{ py: `Xiànzài de shìpín: ${now.item.title.py}`, en: `The video there now: ${now.item.title.en}. It stays in your list, switched off.` }} />}
        {problem("place")}
      </div>

      {place && (
        <>
          <VideoInput
            title={{ py: "Shìpín", en: "The video" }}
            folder={`welcome-videos/${adminId}/`}
            uploadUrl="/api/welcome-video/upload"
            maxSeconds={TEACHING_VIDEO_SECONDS}
            maxMegabytes={TEACHING_VIDEO_MEGABYTES}
            limitHelp={{ py: "Zuì cháng liǎng fēnzhōng. Yuè xiǎo yuè hǎo", en: `At most 2 minutes and ${TEACHING_VIDEO_MEGABYTES} MB. 10 MB is a good size.` }}
            value={draft.video?.path ?? null}
            onChange={(path, info) => change({ thumb: null, video: path && info ? { path, seconds: info.seconds, file: info.video } : null })}
            onBusy={setBusy}
          />
          {problem("video")}
        </>
      )}

      {place && draft.video && (
        <>
          <ThumbnailPicker key={draft.video.path} video={draft.video.file} seconds={draft.video.seconds} picture={draft.thumb} onChange={(thumb) => setDraft((old) => ({ ...old, thumb }))} />
          <ToneField label={{ py: "Pīnyīn biāotí", en: "Title in pinyin" }} value={draft.titlePy} onChange={(titlePy) => change({ titlePy })} min={3} max={WELCOME_TITLE_MAX} required />
          <ToneField label={{ py: "Yīngyǔ biāotí", en: "Title in English" }} value={draft.titleEn} onChange={(titleEn) => change({ titleEn })} min={3} max={WELCOME_TITLE_MAX} required help={{ py: "Zhè shì yí gè jiànyì, nǐ kěyǐ gǎi", en: "The titles are a suggestion. You can change them." }} />
          {problem("titles")}
        </>
      )}

      {place && draft.video && titlesDone(draft) && (
        <>
          <details className="welcome-fold">
            <summary><Captions size={18} aria-hidden="true" /><Bi label={draft.captions ? { py: "Zìmù xuǎn hǎo le", en: `Captions: ${draft.captions.name}` } : { py: "Zìmù (kě xuǎn)", en: "Captions (optional)" }} reportable={false} /><ChevronDown size={18} aria-hidden="true" className="welcome-fold-arrow" /></summary>
            <div className="form-field">
              <Help label={{ py: "Yí gè WebVTT wénjiàn: shàngmiàn pīnyīn, xiàmiàn Yīngyǔ", en: "A WebVTT file (.vtt). Each caption has two lines: pinyin, then English." }} />
              <div className="form-actions">
                <button type="button" className="button" onClick={() => file.current?.click()}><Captions size={18} aria-hidden="true" /><Bi label={{ py: "Xuǎn wénjiàn", en: "Choose a file" }} reportable={false} /></button>
                {draft.captions && <button type="button" className="button" onClick={() => change({ captions: null })}><X size={18} aria-hidden="true" /><Bi label={{ py: "Bú yào zìmù", en: "No captions" }} reportable={false} /></button>}
              </div>
              <input ref={file} type="file" hidden accept=".vtt,text/vtt" aria-label="Choose a caption file" onChange={(event) => { const chosen = event.target.files?.[0]; event.target.value = ""; void chooseCaptions(chosen); }} />
            </div>
          </details>
          {problem("captions")}
          {problem("save")}
          <button type="submit" className="button primary" disabled={pending || busy}><Bi label={pending ? { py: "Zhèngzài bǎocún", en: "Saving…" } : T.save} reportable={false} /></button>
        </>
      )}
    </form>
  );
}

// One video of the list: the title, the place and the switch in one line. A tap on the words opens the rest.
function VideoLine({ video, open, onToggle, onReplace }: { video: RoomVideo; open: boolean; onToggle: () => void; /** Opens the form for the same place. */ onReplace: () => void }) {
  const router = useRouter();
  const [wanted, setWanted] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const { item } = video;
  const place = WELCOME_PLACES[placeOf(video.place)];
  // Another video of the same place can switch this one off, so the page always tells the real side. "wanted" counts only while saving.
  const on = pending && wanted !== null ? wanted : video.shown;

  function run(action: () => ReturnType<typeof deleteWelcomeVideoAction>) {
    setError("");
    start(async () => {
      const result = await orNetworkError(action());
      if (!result.ok) return setError(result.error);
      showToast({ type: "success", py: "Wánchéng le", en: "Done" });
      router.refresh();
    });
  }

  return (
    <article id={`video-${item.id}`} className="card form-stack welcome-anchor">
      <div className="video-line">
        <button type="button" className="video-line-words" aria-expanded={open} onClick={onToggle}>
          <ChevronDown size={18} aria-hidden="true" className="welcome-fold-arrow" data-open={open || undefined} />
          <span>
            <Bi label={item.title} reportable={false} />
            <small className="place-title">{place.name.py} · {place.name.en}</small>
          </span>
        </button>
        <button type="button" role="switch" aria-checked={on} aria-label={`Show: ${item.title.en}`} disabled={pending} className="video-line-switch" onClick={() => { setWanted(!on); run(() => showWelcomeVideoAction(item.id, !on)); }}>
          <span className="say-small"><Bi label={{ py: "Xiǎnshì", en: on ? "Show: on" : "Show: off" }} reportable={false} /></span>
          <span className="pt-switch-track" data-state={on ? "on" : "off"} aria-hidden="true"><span className="pt-switch-thumb" /></span>
        </button>
      </div>
      {!place.built && <Help label={{ py: "Bǎocún le, hái bù xiǎnshì", en: "Saved, not shown yet because the place is not built." }} />}
      <ErrorBox message={error} />
      {open && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- a small private picture */}
          {item.thumb && <img className="welcome-thumb" src={item.thumb} alt="" loading="lazy" />}
          <p className={video.bytes > BIG_FILE ? "welcome-size welcome-size--big" : "welcome-size"}>{(video.bytes / 1024 / 1024).toFixed(1)} MB · {item.length} · {item.captions ? "with captions" : "no captions"}{video.bytes > BIG_FILE ? ". This is a big file for a phone." : ""}</p>
          <Help label={place.where} />
          <div className="form-actions">
            <button type="button" className="button" onClick={() => setPlaying(true)}><Play size={18} aria-hidden="true" /><Bi label={{ py: "Kàn shìpín", en: "Watch" }} reportable={false} /></button>
            <button type="button" className="button" onClick={onReplace}><RefreshCw size={18} aria-hidden="true" /><Bi label={{ py: "Huàn shìpín", en: "Replace" }} reportable={false} /></button>
            <button type="button" className="button danger" disabled={pending} onClick={() => setAsking(true)}><Trash2 size={18} aria-hidden="true" /><Bi label={DELETE} reportable={false} /></button>
          </div>
        </>
      )}
      {playing && <WelcomePlayer video={item} onClose={() => setPlaying(false)} />}
      {asking && <ConfirmDialog title={DELETE} message={{ py: "Shìpín huì yǒngyuǎn shānchú", en: "The video, its picture and its captions are deleted for good." }} confirmLabel={T.delete} danger onCancel={() => setAsking(false)} onConfirm={() => { setAsking(false); run(() => deleteWelcomeVideoAction(item.id)); }} />}
    </article>
  );
}
