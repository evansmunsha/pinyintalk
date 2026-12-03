"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Bi } from "@/components/Bi";
import { UserAvatar } from "@/components/UserAvatar";

export function ProfileImageUpload({
  name,
  initialImageUrl,
}: {
  name: string;
  initialImageUrl: string | null;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [imageUrl, setImageUrl] = useState(initialImageUrl);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState(0);
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function chooseFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;
    event.currentTarget.value = "";
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError("");
    setSuccess("");
  }

  function cancelChoice() {
    setSelectedFile(null);
    setPreviewUrl(null);
    setError("");
    setSuccess("");
    setProgress(0);
  }

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const file = selectedFile;
    if (!file) {
      setError("Choose an image first.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("The image must be no larger than 2 MB.");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("This file type is not supported. Choose a JPG, PNG, or WebP image.");
      return;
    }

    const formData = new FormData();
    formData.set("file", file);
    setPending(true);
    setProgress(0);
    try {
      const result = await new Promise<{ profileImageUrl?: string; error?: string }>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", "/api/profile/image");
        request.upload.onprogress = (progressEvent) => {
          if (progressEvent.lengthComputable) {
            setProgress(Math.round((progressEvent.loaded / progressEvent.total) * 100));
          }
        };
        request.onload = () => {
          let body: { profileImageUrl?: string; error?: string };
          try {
            body = JSON.parse(request.responseText) as { profileImageUrl?: string; error?: string };
          } catch {
            body = {};
          }
          if (request.status < 200 || request.status >= 300 || !body.profileImageUrl) {
            setError(body.error ?? `The upload failed (HTTP ${request.status}). Retry the upload.`);
            resolve({});
            return;
          }
          resolve(body);
        };
        request.onerror = () => reject(new Error("Network error while uploading profile image"));
        request.onabort = () => reject(new Error("Profile image upload was aborted"));
        request.send(formData);
      });
      if (!result.profileImageUrl) return;
      setProgress(100);
      setImageUrl(result.profileImageUrl);
      setSelectedFile(null);
      setPreviewUrl(null);
      setSuccess("Profile picture uploaded successfully.");
      router.refresh();
    } catch (uploadError) {
      console.error("[profile-image] upload request failed:", uploadError);
      setError("Could not reach the upload service. Check your connection and retry.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-semibold">
        <Bi label={{ py: "zhàopiàn", en: "Profile picture" }} align="start" />
      </h2>
      <div className="flex items-center gap-3">
        <UserAvatar name={name} imageUrl={imageUrl} size={64} />
        <p className="text-sm text-stone-600">
          <Bi label={{ py: "shàngchuán JPG, PNG huò WebP, zuìdà 2 MB.", en: "Upload JPG, PNG, or WebP, up to 2 MB." }} align="start" />
        </p>
      </div>
      <form ref={formRef} onSubmit={upload} className="space-y-3">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Choose a profile picture"
          onChange={chooseFile}
          className="sr-only"
        />
        {selectedFile && previewUrl ? (
          <div className="flex items-center gap-3 rounded-xl border border-stone-300 bg-white p-3">
            <Image src={previewUrl} alt="Selected profile picture preview" width={64} height={64} unoptimized className="h-16 w-16 shrink-0 rounded-full object-cover" />
            <div className="min-w-0 flex-1">
              <p className="break-all text-sm font-medium">{selectedFile.name}</p>
              <p className="text-xs text-stone-600">{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</p>
            </div>
            <button type="button" disabled={pending} onClick={() => inputRef.current?.click()} className="min-h-11 px-3">
              Change
            </button>
          </div>
        ) : (
          <button type="button" disabled={pending} onClick={() => inputRef.current?.click()} className="min-h-11 px-4">
            Choose picture
          </button>
        )}
        {selectedFile && (
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className="min-h-11 px-5 disabled:opacity-60">
              <Bi label={{ py: pending ? "zhèngzài shàngchuán" : "shàngchuán zhàopiàn", en: pending ? `Uploading ${progress}%` : "Upload picture" }} />
            </button>
            <button type="button" disabled={pending} onClick={cancelChoice} className="min-h-11 px-4 disabled:opacity-60">
              Cancel
            </button>
          </div>
        )}
        {pending && (
          <div>
            <progress aria-label="Profile picture upload progress" value={progress} max={100} className="h-2 w-full" />
            <p role="status" className="text-sm">{progress}% uploaded</p>
          </div>
        )}
        {success && <p role="status" className="text-sm text-green-700">{success}</p>}
        {!selectedFile && !success && (
          <span className="sr-only">Choose a picture first to enable upload.</span>
        )}
      </form>
      {error && (
        <div role="alert" className="space-y-2 text-sm text-red-700">
          <p>{error}</p>
          <button
            type="button"
            disabled={pending}
            onClick={() => formRef.current?.requestSubmit()}
            className="min-h-11 rounded-xl border border-stone-400 px-4 disabled:opacity-60"
          >
            Retry upload
          </button>
        </div>
      )}
    </section>
  );
}
