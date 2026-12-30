"use client";

// Small forms used only in the admin room.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { decideNativeAction, deleteLooseVideoAction, feedbackAction, moderatePostAction, removeNativeBadgeAction, saveAnnouncementAction, saveLabelAction, saveLessonAction, setSwitchAction, setUserRoleAction, stopAnnouncementAction, suspendUserAction, undoLabelAction } from "@/app/actions/admin";
import { closeCommentReportsAction, closeVideoReportsAction, deleteTeachingVideoAction, deleteVideoCommentAction, hideFromCommunityAction, hideVideoAction, setVideoPermissionAction, setVideosPerDayAction } from "@/app/actions/teaching-videos";
import { decideTeacherAction, decideTeacherChangeAction, deleteApplicationVideoAction } from "@/app/actions/teacher";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { CheckField, ToneField } from "@/components/FormParts";
import { Help } from "@/components/Help";
import { SwitchRow } from "@/components/SwitchRow";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";
import { T, type Label } from "@/lib/ui-text";

type Result = { ok: true } | { ok: false; error: string };

// Runs an admin action, shows "Done" (or other words), and refreshes the page.
function useAdminAction() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  function run(action: () => Promise<Result>, onDone?: () => void, doneText = "Done") {
    setError("");
    start(async () => {
      const result = await orNetworkError(action());
      if (!result.ok) return setError(result.error);
      showToast({ type: "success", py: "Wánchéng le", en: doneText });
      onDone?.();
      router.refresh();
    });
  }
  return { error, setError, pending, run };
}

// A popup that asks for a message, for example the reason for a "no".
function MessageDialog({ title, help, required, doneText, quick, onSend, onClose }: { title: Label; help: Label; required: boolean; /** A reason that is used often. A tap writes it in the box. */ quick?: Label; /** The words shown when it worked. */ doneText?: string; onSend: (message: string) => Promise<Result>; onClose: () => void }) {
  const { error, pending, run } = useAdminAction();
  const [message, setMessage] = useState("");
  return (
    <Dialog title={title} onClose={onClose} busy={pending}>
      <form onSubmit={(event) => { event.preventDefault(); run(() => onSend(message), onClose, doneText); }}>
        <Help label={help} />
        {quick && <button type="button" className="button self-start" onClick={() => setMessage(quick.en)}><Bi label={quick} reportable={false} /></button>}
        <ToneField label={{ py: "Xiāoxi", en: "Message" }} value={message} onChange={setMessage} min={required ? 3 : undefined} max={500} rows={4} required={required} />
        <ErrorBox message={error} />
        <DialogButtons pending={pending} label={T.send} onCancel={onClose} />
      </form>
    </Dialog>
  );
}

// Approve, ask for more information, or decline a teacher application.
export function TeacherDecisionButtons({ applicationId, name, hasVideo }: { applicationId: string; name: string; hasVideo: boolean }) {
  const [open, setOpen] = useState<"approved" | "rejected" | "more_information" | null>(null);
  const text = {
    approved: { title: { py: "Pīzhǔn", en: "Approve" }, help: { py: `${name} huì chéngwéi lǎoshī`, en: `${name} becomes a teacher and gets a message. You may add a few words.` } },
    more_information: { title: { py: "Xūyào gèng duō xìnxī", en: "Ask for more" }, help: { py: "Xiě hái quē shénme, duìfāng kěyǐ zài fā", en: "Write what is missing. The person can change the answers and send them again." } },
    rejected: { title: { py: "Jùjué", en: "Decline" }, help: { py: "Xiě yuányīn. Shísì tiān hòu kěyǐ zài shēnqǐng", en: "Write the reason. The person will read it, and can apply again after 14 days." } },
  } as const;
  return (
    <div className="teacher-actions">
      {(["approved", "more_information", "rejected"] as const).map((decision) => (
        <button key={decision} type="button" className={`button${decision === "approved" ? " primary" : ""}`} onClick={() => setOpen(decision)}><Bi label={text[decision].title} reportable={false} /></button>
      ))}
      {open && <MessageDialog {...text[open]} required={open !== "approved"} doneText={hasVideo && open !== "more_information" ? `Done. To save space, you can delete the video now under ${open === "approved" ? "Approved" : "Declined"}.` : undefined} onClose={() => setOpen(null)} onSend={(message) => decideTeacherAction({ applicationId, decision: open, message })} />}
    </div>
  );
}

// Deletes an application video after the admin confirms. This is the only place that deletes one.
export function DeleteVideoButton({ applicationId }: { applicationId: string }) {
  const [asking, setAsking] = useState(false);
  const { error, pending, run } = useAdminAction();
  return (
    <div className="teacher-actions">
      <button type="button" className="button danger" disabled={pending} onClick={() => setAsking(true)}>
        <Trash2 size={16} aria-hidden="true" />
        <Bi label={{ py: "Shānchú shìpín", en: "Delete video" }} reportable={false} />
      </button>
      <ErrorBox message={error} />
      {asking && (
        <ConfirmDialog title={{ py: "Shānchú shìpín", en: "Delete video" }} message={{ py: "Shìpín huì yǒngyuǎn shānchú, bù néng huīfù", en: "The video will be removed for good. It cannot be brought back." }} confirmLabel={{ py: "Shānchú", en: "Delete" }} danger onCancel={() => setAsking(false)} onConfirm={() => { setAsking(false); run(() => deleteApplicationVideoAction({ applicationId })); }} />
      )}
    </div>
  );
}

// Accept or refuse a teacher's new country.
export function TeacherChangeButtons({ userId }: { userId: string }) {
  const [declining, setDeclining] = useState(false);
  const { error, pending, run } = useAdminAction();
  return (
    <div className="teacher-actions">
      <button type="button" className="button primary" disabled={pending} onClick={() => run(() => decideTeacherChangeAction({ userId, approve: true, message: "" }))}><Bi label={{ py: "Pīzhǔn", en: "Approve" }} reportable={false} /></button>
      <button type="button" className="button" disabled={pending} onClick={() => setDeclining(true)}><Bi label={{ py: "Jùjué", en: "Decline" }} reportable={false} /></button>
      <ErrorBox message={error} />
      {declining && <MessageDialog title={{ py: "Jùjué", en: "Decline" }} help={{ py: "Xiě yuányīn. Lǎo de xìnxī bú biàn", en: "Write the reason. The old details stay on the profile." }} required onClose={() => setDeclining(false)} onSend={(message) => decideTeacherChangeAction({ userId, approve: false, message })} />}
    </div>
  );
}

// Give or refuse the Native speaker badge.
export function NativeDecisionButtons({ userId, name }: { userId: string; name: string }) {
  const [declining, setDeclining] = useState(false);
  const { error, pending, run } = useAdminAction();
  return (
    <div className="teacher-actions">
      <button type="button" className="button primary" disabled={pending} onClick={() => run(() => decideNativeAction({ userId, approve: true, message: "" }))}><Bi label={{ py: "Pīzhǔn", en: "Approve" }} reportable={false} /></button>
      <button type="button" className="button" disabled={pending} onClick={() => setDeclining(true)}><Bi label={{ py: "Jùjué", en: "Decline" }} reportable={false} /></button>
      <ErrorBox message={error} />
      {declining && <MessageDialog title={{ py: "Jùjué", en: "Decline" }} help={{ py: "Xiě yuányīn. Shísì tiān hòu kěyǐ zài shēnqǐng", en: `Write the reason. ${name} will read it, and can ask again after 14 days.` }} required onClose={() => setDeclining(false)} onSend={(message) => decideNativeAction({ userId, approve: false, message })} />}
    </div>
  );
}

// Takes the Native speaker badge away, with a reason.
export function RemoveNativeButton({ userId, name }: { userId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const title = { py: "Qùdiào biāozhì", en: "Remove the badge" };
  return (
    <div className="teacher-actions">
      <button type="button" className="button danger" onClick={() => setOpen(true)}><Bi label={title} reportable={false} /></button>
      {open && <MessageDialog title={title} help={{ py: "Xiě yuányīn, duìfāng huì kàndào", en: `${name} goes back to the last level. Write the reason. The person will read it.` }} required onClose={() => setOpen(false)} onSend={(message) => removeNativeBadgeAction({ userId, message })} />}
    </div>
  );
}

// The buttons under one feedback message. A kind word on the first page has "Do not show it": one tap takes it off. "Show on the first page" is only there when the person allowed it.
export function FeedbackButtons({ id, status, mayShow }: { id: string; status: string; mayShow: boolean }) {
  const [asking, setAsking] = useState(false);
  const { error, pending, run } = useAdminAction();
  const REMOVE = { py: "Shānchú", en: "Delete" };
  const send = (action: "read" | "hidden" | "shown" | "delete") => run(() => feedbackAction({ id, action }));
  return (
    <div className="teacher-actions">
      {mayShow && status !== "shown" && <button type="button" className="button primary" disabled={pending} onClick={() => send("shown")}><Bi label={{ py: "Fàng zài shǒuyè", en: "Show on the first page" }} reportable={false} /></button>}
      {status === "shown" && <button type="button" className="button primary" disabled={pending} onClick={() => send("read")}><Bi label={{ py: "Bú yào xiǎnshì", en: "Do not show it" }} reportable={false} /></button>}
      {status === "new" && <button type="button" className="button" disabled={pending} onClick={() => send("read")}><Bi label={{ py: "Biāojì yǐ dú", en: "Mark as read" }} reportable={false} /></button>}
      {status !== "hidden" && status !== "shown" && <button type="button" className="button" disabled={pending} onClick={() => send("hidden")}><Bi label={{ py: "Yǐncáng", en: "Hide" }} reportable={false} /></button>}
      <button type="button" className="button danger" disabled={pending} onClick={() => setAsking(true)}><Bi label={REMOVE} reportable={false} /></button>
      <ErrorBox message={error} />
      {asking && <ConfirmDialog title={REMOVE} message={{ py: "Yào shānchú zhè tiáo xiāoxi ma?", en: "This message will be removed for good. It cannot be brought back." }} confirmLabel={REMOVE} danger onCancel={() => setAsking(false)} onConfirm={() => { setAsking(false); send("delete"); }} />}
    </div>
  );
}

// Plays or deletes one video file that belongs to no application. The video loads only when the admin taps play.
export function LooseVideo({ path, draft = false }: { path: string; /** True for a video in an unfinished form. */ draft?: boolean }) {
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState(false);
  const { error, pending, run } = useAdminAction();
  const title = { py: "Shānchú shìpín", en: "Delete video" };
  return (
    <>
      {failed
        ? <ErrorBox message="The video could not be played. Please reload the page." />
        : <video className="form-video" src={`/api/admin/video?path=${encodeURIComponent(path)}`} controls preload="none" playsInline controlsList="nodownload" onError={() => setFailed(true)} />}
      <div className="teacher-actions">
        <button type="button" className="button danger" disabled={pending} onClick={() => setAsking(true)}><Trash2 size={16} aria-hidden="true" /><Bi label={title} reportable={false} /></button>
        <ErrorBox message={error} />
      </div>
      {asking && <ConfirmDialog title={title} message={draft ? { py: "Zhège rén kěnéng hái zài tiánxiě. Shānchú yǐhòu bù néng huīfù", en: "This person may still be working on the form. The video cannot be brought back." } : { py: "Shìpín huì yǒngyuǎn shānchú, bù néng huīfù", en: "The video will be removed for good. It cannot be brought back." }} confirmLabel={{ py: "Shānchú", en: "Delete" }} danger onCancel={() => setAsking(false)} onConfirm={() => { setAsking(false); run(() => deleteLooseVideoAction({ path, draft })); }} />}
    </>
  );
}

// Remove, warn or dismiss for a reported post, and suspend for its owner.
export function PostModerationButtons({ reportId, owner }: { reportId: string; owner: { id: string; name: string } | null }) {
  const [open, setOpen] = useState<"remove" | "warn" | "dismiss" | null>(null);
  const { error, pending, run } = useAdminAction();
  return (
    <div className="teacher-actions">
      <button type="button" className="button danger" disabled={pending} onClick={() => setOpen("remove")}><Bi label={{ py: "Shānchú tiězi", en: "Remove post" }} reportable={false} /></button>
      {owner && <button type="button" className="button" disabled={pending} onClick={() => setOpen("warn")}><Bi label={{ py: "Jǐnggào", en: "Warn owner" }} reportable={false} /></button>}
      <button type="button" className="button" disabled={pending} onClick={() => setOpen("dismiss")}><Bi label={{ py: "Hūlüè", en: "Dismiss" }} reportable={false} /></button>
      {owner && <SuspendButton userId={owner.id} name={owner.name} suspended={false} />}
      <ErrorBox message={error} />
      {open === "dismiss" && (
        <ConfirmDialog title={{ py: "Hūlüè bàogào", en: "Dismiss report" }} message={{ py: "Zhège tiězi méiyǒu wèntí ma?", en: "Close this report and keep the post?" }} confirmLabel={{ py: "Hūlüè", en: "Dismiss" }} onCancel={() => setOpen(null)} onConfirm={() => { setOpen(null); run(() => moderatePostAction({ reportId, action: "dismiss", message: "" })); }} />
      )}
      {(open === "remove" || open === "warn") && (
        <MessageDialog
          title={open === "remove" ? { py: "Shānchú tiězi", en: "Remove post" } : { py: "Jǐnggào", en: "Warn owner" }}
          help={open === "remove" ? { py: "Tiězi hé lùyīn huì yǒngyuǎn shānchú", en: "The post and its recordings are deleted for good. The owner gets a message. You may add a reason." } : { py: "Tiězi bù shānchú. Xiě yào gǎi shénme", en: "The post stays. Write what the owner should change." }}
          required={open === "warn"}
          onClose={() => setOpen(null)}
          onSend={(message) => moderatePostAction({ reportId, action: open, message })}
        />
      )}
    </div>
  );
}

// Stops a person from signing in, or lets them back in.
export function SuspendButton({ userId, name, suspended }: { userId: string; name: string; suspended: boolean }) {
  const [open, setOpen] = useState(false);
  const { error, pending, run } = useAdminAction();
  if (suspended) {
    return (
      <>
        <button type="button" className="button" disabled={pending} onClick={() => run(() => suspendUserAction({ userId, suspend: false, reason: "" }))}><Bi label={{ py: "Jiěchú tíngyòng", en: "Let back in" }} reportable={false} /></button>
        <ErrorBox message={error} />
      </>
    );
  }
  return (
    <>
      <button type="button" className="button danger" onClick={() => setOpen(true)}><Bi label={{ py: "Tíngyòng zhànghào", en: "Suspend person" }} reportable={false} /></button>
      {open && <MessageDialog title={{ py: "Tíngyòng zhànghào", en: "Suspend person" }} help={{ py: "Zhège rén bù néng zài dēnglù. Xiě yuányīn", en: `${name} is signed out and cannot sign in again until you let them back in. Write the reason for your own records.` }} required quick={{ py: "Bù mǎn shíbā suì", en: "Under 18" }} onClose={() => setOpen(false)} onSend={(reason) => suspendUserAction({ userId, suspend: true, reason })} />}
    </>
  );
}

// Changes a person's level or teacher role.
export function RoleForm({ userId, role }: { userId: string; role: string }) {
  const { error, pending, run } = useAdminAction();
  const [next, setNext] = useState(role);
  const [asking, setAsking] = useState(false);
  const save = () => run(() => setUserRoleAction({ userId, role: next }));
  const title = { py: "Bú zài shì lǎoshī", en: "No longer a teacher" };
  return (
    // Taking the Teacher role away also deletes the teaching videos, so the app asks first.
    <form className="form-field" onSubmit={(event) => { event.preventDefault(); if (role === "teacher") setAsking(true); else save(); }}>
      {asking && <ConfirmDialog title={title} message={{ py: "Zhège rén de jiāoxué shìpín huì shānchú, bù néng huīfù", en: "Their teaching videos will be deleted for good." }} confirmLabel={T.continue} danger onCancel={() => setAsking(false)} onConfirm={() => { setAsking(false); save(); }} />}
      <div className="form-actions">
        <select aria-label="Role" value={next} onChange={(event) => setNext(event.target.value)}>
          <option value="beginner">Chūjí — Beginner</option>
          <option value="learner">Xuéxí zhě — Learner</option>
          <option value="advanced">Jìnjí — Advanced</option>
          <option value="teacher">Lǎoshī — Teacher</option>
        </select>
        <button className="button" disabled={pending || next === role}><Bi label={T.save} reportable={false} /></button>
      </div>
      <ErrorBox message={error} />
    </form>
  );
}

// "Can post videos" for one teacher, in the People page of the admin room. It is off until the admin switches it on.
export function VideoPermissionSwitch({ teacherId, initial }: { teacherId: string; initial: boolean }) {
  const { error, pending, run } = useAdminAction();
  const [on, setOn] = useState(initial);
  return (
    <>
      <SwitchRow label={{ py: "Kěyǐ fābiǎo shìpín", en: "Can post videos" }} on={on} disabled={pending} onChange={(next) => run(() => setVideoPermissionAction(teacherId, next), () => setOn(next))} />
      <ErrorBox message={error} />
    </>
  );
}

// How many teaching videos a teacher can post in a day.
export function VideosPerDay({ initial }: { initial: number }) {
  const { error, pending, run } = useAdminAction();
  const [count, setCount] = useState(initial);
  return (
    <div className="card form-stack">
      <Bi label={{ py: "Lǎoshī měi tiān kěyǐ fā jǐ gè shìpín", en: "Videos a teacher can post in a day" }} reportable={false} />
      <div className="button-row" role="group" aria-label="Videos a day">
        {[1, 2, 3].map((number) => <button key={number} type="button" aria-pressed={count === number} disabled={pending} className={`button${count === number ? " primary" : ""}`} onClick={() => run(() => setVideosPerDayAction(number), () => setCount(number))}>{number}</button>)}
      </div>
      <ErrorBox message={error} />
    </div>
  );
}

// Hide, delete, or close the reports of one teaching video.
export function TeacherVideoButtons({ videoId, hidden, reports, community }: { videoId: string; hidden: boolean; reports: number; /** Null before the database push. */ community: { inCommunity: boolean; hiddenFromCommunity: boolean } | null }) {
  const { error, pending, run } = useAdminAction();
  const [asking, setAsking] = useState(false);
  const title = { py: "Shānchú shìpín", en: "Delete video" };
  return (
    <div className="teacher-actions">
      <button type="button" className="button" disabled={pending} onClick={() => run(() => hideVideoAction(videoId, !hidden))}><Bi label={hidden ? { py: "Zài xiǎnshì", en: "Show again" } : { py: "Yǐncáng", en: "Hide" }} reportable={false} /></button>
      {community?.inCommunity && <button type="button" className="button" disabled={pending} onClick={() => run(() => hideFromCommunityAction(videoId, !community.hiddenFromCommunity))}><Bi label={community.hiddenFromCommunity ? { py: "Fàng huí shèqū", en: "Show in Community again" } : { py: "Cóng shèqū yǐncáng", en: "Hide from Community" }} reportable={false} /></button>}
      {reports > 0 && <button type="button" className="button" disabled={pending} onClick={() => run(() => closeVideoReportsAction(videoId))}><Bi label={{ py: "Méiyǒu wèntí", en: "It is fine, close the reports" }} reportable={false} /></button>}
      <button type="button" className="button danger" disabled={pending} onClick={() => setAsking(true)}><Trash2 size={16} aria-hidden="true" /><Bi label={title} reportable={false} /></button>
      <ErrorBox message={error} />
      {asking && <ConfirmDialog title={title} message={{ py: "Shìpín huì yǒngyuǎn shānchú, bù néng huīfù", en: "The video will be removed for good. The teacher is told." }} confirmLabel={T.delete} danger onCancel={() => setAsking(false)} onConfirm={() => { setAsking(false); run(() => deleteTeachingVideoAction(videoId)); }} />}
    </div>
  );
}

// Delete a reported comment, or close the reports and keep it.
export function CommentReportButtons({ commentId }: { commentId: string }) {
  const { error, pending, run } = useAdminAction();
  const [asking, setAsking] = useState(false);
  const title = { py: "Shānchú pínglùn", en: "Delete comment" };
  return (
    <div className="teacher-actions">
      <button type="button" className="button" disabled={pending} onClick={() => run(() => closeCommentReportsAction(commentId))}><Bi label={{ py: "Méiyǒu wèntí", en: "It is fine, close the reports" }} reportable={false} /></button>
      <button type="button" className="button danger" disabled={pending} onClick={() => setAsking(true)}><Trash2 size={16} aria-hidden="true" /><Bi label={title} reportable={false} /></button>
      <ErrorBox message={error} />
      {asking && <ConfirmDialog title={title} message={{ py: "Pínglùn hé tā de huífù dōu huì shānchú", en: "The comment and its replies will be removed for good." }} confirmLabel={T.delete} danger onCancel={() => setAsking(false)} onConfirm={() => { setAsking(false); run(() => deleteVideoCommentAction(commentId)); }} />}
    </div>
  );
}

// Changes the words of one label.
export function LabelForm({ labelKey, py, en }: { labelKey: string; py: string; en: string }) {
  const { error, pending, run } = useAdminAction();
  const [form, setForm] = useState({ py, en });
  return (
    <form className="form-stack" onSubmit={(event) => { event.preventDefault(); run(() => saveLabelAction({ key: labelKey, ...form })); }}>
      <ToneField label={{ py: "Pīnyīn", en: "Pinyin" }} value={form.py} onChange={(value) => setForm({ ...form, py: value })} max={500} rows={form.py.length > 60 ? 3 : undefined} required />
      <ToneField label={{ py: "Yīngyǔ", en: "English" }} value={form.en} onChange={(value) => setForm({ ...form, en: value })} max={1000} rows={form.en.length > 60 ? 3 : undefined} required />
      <ErrorBox message={error} />
      <button className="button primary" disabled={pending}><Bi label={T.save} reportable={false} /></button>
    </form>
  );
}

// Puts back the words from before a change.
export function UndoLabelButton({ changeId }: { changeId: string }) {
  const { error, pending, run } = useAdminAction();
  return (
    <>
      <button type="button" className="button" disabled={pending} onClick={() => run(() => undoLabelAction(changeId))}><Bi label={{ py: "Chèxiāo", en: "Undo" }} reportable={false} /></button>
      <ErrorBox message={error} />
    </>
  );
}

// One on/off switch on the Settings page. If saving fails, the switch goes back.
export function SettingSwitch({ settingKey, label, help, initial }: { settingKey: string; label: Label; help: Label; initial: boolean }) {
  const { error, pending, run } = useAdminAction();
  const [saved, setSaved] = useState(initial);
  const [wanted, setWanted] = useState(initial);
  // While saving, the switch already shows the new side. After an error it shows the saved side again.
  const on = pending ? wanted : saved;
  function toggle() {
    const next = !saved;
    setWanted(next);
    run(() => setSwitchAction({ key: settingKey, on: next }), () => setSaved(next));
  }
  return (
    <div className="card form-stack">
      <SwitchRow label={label} on={on} disabled={pending} onChange={toggle} />
      <Help label={help} />
      <ErrorBox message={error} />
    </div>
  );
}

// Writes the message shown at the top of the app.
export function AnnouncementForm({ active }: { active: boolean }) {
  const { error, pending, run } = useAdminAction();
  const [form, setForm] = useState({ py: "", en: "" });
  return (
    <form className="card form-stack" onSubmit={(event) => { event.preventDefault(); run(() => saveAnnouncementAction(form), () => setForm({ py: "", en: "" })); }}>
      <ToneField label={{ py: "Pīnyīn", en: "Pinyin" }} value={form.py} onChange={(value) => setForm({ ...form, py: value })} max={200} required />
      <ToneField label={{ py: "Yīngyǔ", en: "English" }} value={form.en} onChange={(value) => setForm({ ...form, en: value })} max={300} required />
      <ErrorBox message={error} />
      <div className="teacher-actions">
        <button className="button primary" disabled={pending}><Bi label={{ py: "Xiǎnshì", en: "Show it" }} reportable={false} /></button>
        {active && <button type="button" className="button" disabled={pending} onClick={() => run(stopAnnouncementAction)}><Bi label={{ py: "Tíngzhǐ xiǎnshì", en: "Stop showing" }} reportable={false} /></button>}
      </div>
    </form>
  );
}

export type LessonValues = { id: string; title: string; titleEnglish: string; descriptionPinyin: string; description: string; objectives: Array<{ py: string; en: string }>; vocabulary: Array<{ pinyin: string; meaning: string }>; isActive: boolean };

// Edits the words of one lesson.
export function LessonForm({ initial }: { initial: LessonValues }) {
  const { error, pending, run } = useAdminAction();
  const [form, setForm] = useState(initial);
  const set = <K extends keyof LessonValues>(key: K, value: LessonValues[K]) => setForm((old) => ({ ...old, [key]: value }));
  return (
    <form className="card form-stack" onSubmit={(event) => { event.preventDefault(); run(() => saveLessonAction(form)); }}>
      <ToneField label={{ py: "Biāotí", en: "Title in pinyin" }} value={form.title} onChange={(value) => set("title", value)} max={120} required />
      <ToneField label={{ py: "Yīngyǔ biāotí", en: "Title in English" }} value={form.titleEnglish} onChange={(value) => set("titleEnglish", value)} max={120} required />
      <ToneField label={{ py: "Jièshào", en: "Description in pinyin" }} value={form.descriptionPinyin} onChange={(value) => set("descriptionPinyin", value)} max={1500} rows={4} required />
      <ToneField label={{ py: "Yīngyǔ jièshào", en: "Description in English" }} value={form.description} onChange={(value) => set("description", value)} max={1500} rows={4} required />
      <h2><Bi label={{ py: "Xuéxí mùbiāo", en: "What you will learn" }} reportable={false} /></h2>
      {form.objectives.map((item, index) => (
        <div key={index} className="app-quote form-stack">
          <ToneField label={{ py: "Pīnyīn", en: `Pinyin ${index + 1}` }} value={item.py} onChange={(py) => set("objectives", form.objectives.map((old, i) => (i === index ? { ...old, py } : old)))} max={300} required />
          <ToneField label={{ py: "Yīngyǔ", en: `English ${index + 1}` }} value={item.en} onChange={(en) => set("objectives", form.objectives.map((old, i) => (i === index ? { ...old, en } : old)))} max={300} required />
        </div>
      ))}
      <h2><Bi label={{ py: "Duǎnyǔ", en: "Phrases" }} reportable={false} /></h2>
      <Help label={{ py: "Zhǐ gǎi pīnxiě hé yìsi, bú yào huàn duǎnyǔ", en: "Only correct spelling and meaning. The voice still says the old words." }} />
      {form.vocabulary.map((item, index) => (
        <div key={index} className="app-quote form-stack">
          <ToneField label={{ py: "Pīnyīn", en: `Pinyin ${index + 1}` }} value={item.pinyin} onChange={(pinyin) => set("vocabulary", form.vocabulary.map((old, i) => (i === index ? { ...old, pinyin } : old)))} max={120} required />
          <ToneField label={{ py: "Yìsi", en: `Meaning ${index + 1}` }} value={item.meaning} onChange={(meaning) => set("vocabulary", form.vocabulary.map((old, i) => (i === index ? { ...old, meaning } : old)))} max={200} required />
        </div>
      ))}
      <CheckField checked={form.isActive} onChange={(value) => set("isActive", value)}><Bi label={{ py: "Xuéshēng kěyǐ kànjiàn", en: "Learners can see this lesson" }} reportable={false} /></CheckField>
      <ErrorBox message={error} />
      <button className="button primary" disabled={pending}><Bi label={T.save} reportable={false} /></button>
    </form>
  );
}
