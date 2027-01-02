"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, ListChecks } from "lucide-react";
import { Bi, ErrorBox } from "@/components/Bi";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { ToneField } from "@/components/FormParts";
import { PicturePicker } from "@/components/PicturePicker";
import { QuizForm } from "@/components/QuizForm";
import { sendPicture } from "@/lib/send-picture";
import { showToast } from "@/lib/toast";
import { PICTURE, QUIZ } from "@/lib/ui-text";

// Two buttons for the teacher of a group: a quiz and a picture post. Each one shows only when the database knows it.
export function GroupTeacherTools({ groupId, quizzes, pictures }: { groupId: string; quizzes: boolean; pictures: boolean }) {
  const [open, setOpen] = useState<"quiz" | "picture" | null>(null);
  const close = () => setOpen(null);
  if (!quizzes && !pictures) return null;
  return (
    <div className="form-actions">
      {quizzes && (
        <button type="button" className="button" aria-haspopup="dialog" onClick={() => setOpen("quiz")}>
          <ListChecks size={18} aria-hidden="true" />
          <Bi label={QUIZ.make} reportable={false} />
        </button>
      )}
      {pictures && (
        <button type="button" className="button" aria-haspopup="dialog" onClick={() => setOpen("picture")}>
          <ImagePlus size={18} aria-hidden="true" />
          <Bi label={PICTURE.post} reportable={false} />
        </button>
      )}
      {open === "quiz" && <QuizForm groupId={groupId} onClose={close} />}
      {open === "picture" && <PicturePostForm groupId={groupId} onClose={close} />}
    </div>
  );
}

function PicturePostForm({ groupId, onClose }: { groupId: string; onClose: () => void }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [meaning, setMeaning] = useState("");
  const [alt, setAlt] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) return;
    setError("");
    start(async () => {
      const result = await sendPicture(`/api/community/groups/${groupId}/picture-post`, file, { text, meaning, alt });
      if (!result.ok) return setError(result.error);
      showToast({ type: "success", ...PICTURE.posted });
      onClose();
      router.refresh();
    });
  }

  return (
    <Dialog title={PICTURE.postTitle} onClose={onClose} busy={pending}>
      <form onSubmit={submit}>
        <PicturePicker shape="post" file={file} onFile={setFile} />
        <ToneField label={PICTURE.text} value={text} onChange={setText} max={500} min={3} rows={2} required />
        <ToneField label={PICTURE.meaning} value={meaning} onChange={setMeaning} max={300} rows={2} />
        <ToneField label={PICTURE.alt} value={alt} onChange={setAlt} max={120} />
        <ErrorBox message={error} />
        <DialogButtons pending={pending} disabled={!file} label={PICTURE.post} onCancel={onClose} />
      </form>
    </Dialog>
  );
}
