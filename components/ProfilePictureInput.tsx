"use client";

import { useRef, useState } from "react";
import { Bi } from "@/components/Bi";
import { UserAvatar } from "@/components/UserAvatar";

// Chooses and uploads the profile picture. The server makes it small and square.
export function ProfilePictureInput({ name, imageUrl, onUploaded }: { name: string; imageUrl: string | null; onUploaded?: (url: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(imageUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError("Choose a JPG, PNG, or WebP picture up to 2 MB.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/profile/image", { method: "POST", body: form });
      const data = (await response.json()) as { profileImageUrl?: string; error?: string };
      if (!response.ok || !data.profileImageUrl) throw new Error(data.error ?? "Upload failed. Please try again.");
      setUrl(data.profileImageUrl);
      onUploaded?.(data.profileImageUrl);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="form-field">
      <div className="form-picture">
        <UserAvatar name={name} imageUrl={url} size={64} />
        <button type="button" className="button" disabled={busy} onClick={() => input.current?.click()}>
          <Bi label={busy ? { py: "Shàngchuán zhōng…", en: "Uploading…" } : { py: "Xuǎn zhàopiàn", en: "Choose picture" }} reportable={false} />
        </button>
      </div>
      <input ref={input} type="file" hidden accept="image/jpeg,image/png,image/webp" aria-label="Choose picture" onChange={upload} />
      {error && <p role="alert" className="form-error">{error}</p>}
    </div>
  );
}
