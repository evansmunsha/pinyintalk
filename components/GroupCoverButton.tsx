"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImageIcon } from "lucide-react";
import { removeGroupCoverAction } from "@/app/actions/group-posts";
import { Bi, ErrorBox } from "@/components/Bi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Dialog } from "@/components/Dialog";
import { DialogButtons } from "@/components/DialogButtons";
import { ToneField } from "@/components/FormParts";
import { PicturePicker } from "@/components/PicturePicker";
import type { Cover } from "@/lib/group-cover";
import { orNetworkError } from "@/lib/safe-action";
import { sendPicture } from "@/lib/send-picture";
import { showToast } from "@/lib/toast";
import { GROUP, T } from "@/lib/ui-text";

// Adds, changes or removes the cover of a group. Only the person who made the group and the admin see it, and the server checks again.
export function GroupCoverButton({ groupId, cover }: { groupId: string; cover: Cover | null }) {
  const router = useRouter();
  const [view, setView] = useState<"closed" | "edit" | "remove">("closed");
  const [file, setFile] = useState<File | null>(null);
  const [alt, setAlt] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function open(next: typeof view) {
    setError("");
    setFile(null);
    setAlt(cover?.alt ?? "");
    setView(next);
  }

  function finish(result: { ok: true } | { ok: false; error: string }) {
    if (!result.ok) {
      setView("edit");
      return setError(result.error);
    }
    setView("closed");
    showToast({ type: "success", ...GROUP.coverSaved });
    router.refresh();
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (!file) return;
    setError("");
    start(async () => finish(await sendPicture(`/api/community/groups/${groupId}/cover`, file, { alt })));
  }

  return (
    <>
      <button type="button" className="button" aria-haspopup="dialog" onClick={() => open("edit")}>
        <ImageIcon size={16} aria-hidden="true" />
        <Bi label={cover ? GROUP.changeCover : GROUP.addCover} reportable={false} />
      </button>
      {view === "edit" && (
        <Dialog title={GROUP.cover} onClose={() => setView("closed")} busy={pending}>
          <form onSubmit={save}>
            <PicturePicker shape="cover" file={file} onFile={setFile} current={cover?.url} help={GROUP.coverHelp} />
            {file && <ToneField label={GROUP.coverAlt} value={alt} onChange={setAlt} max={120} help={GROUP.coverAltHelp} />}
            <ErrorBox message={error} />
            {cover && !file && (
              <button type="button" className="button danger" disabled={pending} onClick={() => setView("remove")}><Bi label={GROUP.removeCover} reportable={false} /></button>
            )}
            <DialogButtons pending={pending} disabled={!file} label={T.save} onCancel={() => setView("closed")} />
          </form>
        </Dialog>
      )}
      {view === "remove" && (
        <ConfirmDialog
          title={GROUP.removeCoverAsk}
          message={GROUP.removeCoverHelp}
          confirmLabel={T.delete}
          danger
          onCancel={() => setView("edit")}
          onConfirm={() => { if (!pending) start(async () => finish(await orNetworkError(removeGroupCoverAction(groupId)))); }}
        />
      )}
    </>
  );
}
