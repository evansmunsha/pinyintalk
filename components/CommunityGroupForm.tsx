"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createCommunityGroupAction } from "@/app/actions/community-groups";
import { Bi, ErrorBox } from "@/components/Bi";
import { ToneField } from "@/components/FormParts";
import { PicturePicker } from "@/components/PicturePicker";
import { ToneTextInput } from "@/components/ToneTextInput";
import { orNetworkError } from "@/lib/safe-action";
import { sendPicture } from "@/lib/send-picture";
import { showToast } from "@/lib/toast";
import { GROUP } from "@/lib/ui-text";

// The form to make a learning group. Only teachers see it, and the server checks again.
// covers: the picture part shows only when the database knows covers.
export function CommunityGroupForm({ covers }: { covers: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [cover, setCover] = useState<File | null>(null);
  const [coverAlt, setCoverAlt] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const nameInputId = useId();
  const descriptionInputId = useId();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    start(async () => {
      const result = await orNetworkError(createCommunityGroupAction({ name, description }));
      if (!result.ok) return setError(result.error);
      if (!result.groupId) return;
      // The group is there now. When only the picture fails, the teacher can add it on the page of the group.
      const sent = cover ? await sendPicture(`/api/community/groups/${result.groupId}/cover`, cover, { alt: coverAlt }) : null;
      if (sent && !sent.ok) showToast({ type: "error", ...GROUP.coverFailed });
      router.push(`/community/groups/${result.groupId}`);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3 bg-white p-4 shadow-sm" style={{ borderRadius: "8px" }}>
      <h2 className="text-section font-semibold"><Bi label={{ py: "Chuàngjiàn xuéxí xiǎozǔ", en: "Create a group" }} align="start" /></h2>
      <div className="block">
        <label htmlFor={nameInputId}>
          <Bi label={{ py: "Xiǎozǔ míngchēng", en: "Group name" }} align="start" className="mb-1" />
        </label>
        <ToneTextInput
          value={name}
          onChange={setName}
          inputProps={{ id: nameInputId, required: true, minLength: 2, maxLength: 80, className: "min-h-12 w-full border border-stone-300 px-3", style: { borderRadius: "8px" } }}
        />
      </div>
      <div className="block">
        <label htmlFor={descriptionInputId}>
          <Bi label={{ py: "Jièshào", en: "Description" }} align="start" className="mb-1" />
        </label>
        <ToneTextInput
          as="textarea"
          value={description}
          onChange={setDescription}
          inputProps={{ id: descriptionInputId, required: true, minLength: 10, maxLength: 500, rows: 3, className: "w-full border border-stone-300 p-3", style: { borderRadius: "8px" } }}
        />
      </div>
      {covers && (
        <fieldset className="form-field">
          <legend><Bi label={GROUP.cover} /></legend>
          <PicturePicker shape="cover" file={cover} onFile={setCover} help={GROUP.coverHelp} />
          {cover && <ToneField label={GROUP.coverAlt} value={coverAlt} onChange={setCoverAlt} max={120} help={GROUP.coverAltHelp} />}
        </fieldset>
      )}
      <ErrorBox message={error} />
      <button disabled={pending} className="button primary w-full">
        <Bi label={{ py: pending ? "Zhèngzài chuàngjiàn…" : "Chuàngjiàn xiǎozǔ", en: pending ? "Creating…" : "Create group" }} reportable={false} />
      </button>
    </form>
  );
}
