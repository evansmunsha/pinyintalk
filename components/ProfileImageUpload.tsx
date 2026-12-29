"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Bi } from "@/components/Bi";
import { UserAvatar } from "@/components/UserAvatar";

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function formatFileSize(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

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
  const [tooLarge, setTooLarge] = useState(false);
  const [shrinking, setShrinking] = useState(false);
  const [retryable, setRetryable] = useState(false);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function chooseFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;
    event.currentTarget.value = "";
    if (!file) return;
    setError("");
    setSuccess("");
    setRetryable(false);
    setTooLarge(false);
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setError("This file type is not supported. Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size === 0) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setError("The selected image is empty. Choose another file.");
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setTooLarge(file.size > MAX_FILE_SIZE);
    if (file.size > MAX_FILE_SIZE) {
      setError("");
    }
  }

  function cancelChoice() {
    setSelectedFile(null);
    setPreviewUrl(null);
    setError("");
    setSuccess("");
    setProgress(0);
    setTooLarge(false);
    setRetryable(false);
  }

  async function shrinkSelectedImage() {
    if (!selectedFile) return;
    const originalSize = selectedFile.size;
    setShrinking(true);
    setError("");
    setSuccess("");
    try {
      const bitmap = await createImageBitmap(selectedFile);
      try {
        const canvas = document.createElement("canvas");
        const initialScale = Math.min(1, 1600 / bitmap.width, 1600 / bitmap.height);
        let scale = initialScale;
        let quality = 0.86;

        for (let attempt = 0; attempt < 8; attempt++) {
          canvas.width = Math.max(1, Math.round(bitmap.width * scale));
          canvas.height = Math.max(1, Math.round(bitmap.height * scale));
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Image canvas is unavailable");
          context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

          const compressed = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
              (blob) => blob ? resolve(blob) : reject(new Error("Image compression failed")),
              "image/webp",
              quality
            );
          });
          if (compressed.size <= MAX_FILE_SIZE) {
            const baseName = selectedFile.name.replace(/\.[^.]+$/, "") || "profile-image";
            const compressedFile = new File([compressed], `${baseName}.webp`, {
              type: "image/webp",
              lastModified: Date.now(),
            });
            setSelectedFile(compressedFile);
            setPreviewUrl(URL.createObjectURL(compressedFile));
            setTooLarge(false);
            const savedPercent = Math.round((1 - compressedFile.size / originalSize) * 100);
            setSuccess(`Optimized from ${formatFileSize(originalSize)} to ${formatFileSize(compressedFile.size)} (${savedPercent}% smaller). Ready to upload.`);
            return;
          }
          scale *= 0.78;
          quality = Math.max(0.5, quality - 0.05);
        }
        setError("This image could not be reduced below 2 MB. Choose a smaller image.");
      } finally {
        bitmap.close();
      }
    } catch (shrinkError) {
      console.error("[profile-image] browser image resize failed:", shrinkError);
      setError("This image could not be resized in your browser. Choose a smaller image.");
    } finally {
      setShrinking(false);
    }
  }

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setRetryable(false);
    const file = selectedFile;
    if (!file) {
      setError("Choose an image first.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("The image must be no larger than 2 MB.");
      return;
    }
    if (!ACCEPTED_TYPES.includes(file.type)) {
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
            setRetryable(true);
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
      setRetryable(false);
      router.refresh();
    } catch (uploadError) {
      console.error("[profile-image] upload request failed:", uploadError);
      setError("Could not reach the upload service. Check your connection and retry.");
      setRetryable(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg bg-white p-4 shadow-sm">
      <h2 className="text-section font-semibold">
        <Bi label={{ py: "Zhàopiàn", en: "Profile picture" }} align="start" />
      </h2>
      <div className="flex items-center gap-3">
        <UserAvatar name={name} imageUrl={imageUrl} size={64} />
        <p className="text-help text-stone-600">
          <Bi label={{ py: "Shàngchuán JPG, PNG huò WebP, zuìdà 2 MB.", en: "Upload JPG, PNG, or WebP, up to 2 MB." }} align="start" />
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
          <div className="flex items-center justify-between gap-3 rounded-lg border border-stone-300 bg-white p-3">
            <Image src={previewUrl} alt="Selected profile picture preview" width={64} height={64} unoptimized className="h-16 w-16 shrink-0 rounded-full object-cover" />
            <button type="button" disabled={pending || shrinking} onClick={() => inputRef.current?.click()} className="min-h-11 px-3 disabled:opacity-60">
              Change
            </button>
          </div>
        ) : (
          <button type="button" disabled={pending} onClick={() => inputRef.current?.click()} className="min-h-11 px-4">
            Choose picture
          </button>
        )}
        {tooLarge && selectedFile && (
          <div className="space-y-2" role="status">
            <p className="text-help">This image is over 2 MB. Shrink it in your browser before uploading.</p>
            <button type="button" disabled={shrinking || pending} onClick={shrinkSelectedImage} className="min-h-11 px-4 disabled:opacity-60">
              {shrinking ? "Shrinking image…" : "Shrink image"}
            </button>
            {shrinking && (
              <div role="status" className="space-y-1">
                <progress aria-label="Optimizing profile picture" className="h-2 w-full" />
                <p className="text-help">Optimizing your picture in this browser…</p>
              </div>
            )}
          </div>
        )}
        {selectedFile && (
          <div className="flex gap-2">
            <button type="submit" disabled={pending || tooLarge || shrinking} className="min-h-11 px-5 disabled:opacity-60">
              <Bi label={{ py: pending ? "zhèngzài shàngchuán" : "shàngchuán zhàopiàn", en: pending ? `Uploading ${progress}%` : "Upload picture" }} />
            </button>
            <button type="button" disabled={pending || shrinking} onClick={cancelChoice} className="min-h-11 px-4 disabled:opacity-60">
              Cancel
            </button>
          </div>
        )}
        {pending && (
          <div>
            <progress aria-label="Profile picture upload progress" value={progress} max={100} className="h-2 w-full" />
            <p role="status" className="text-help">{progress}% uploaded</p>
          </div>
        )}
        {success && <p role="status" className="text-help text-green-700">{success}</p>}
        {!selectedFile && !success && (
          <span className="sr-only">Choose a picture first to enable upload.</span>
        )}
      </form>
      {error && (
        <div role="alert" className="space-y-2 text-help text-red-700">
          <p>{error}</p>
          {retryable && <button
            type="button"
            disabled={pending}
            onClick={() => formRef.current?.requestSubmit()}
            className="min-h-11 rounded-lg border border-stone-400 px-4 disabled:opacity-60"
          >
            Retry upload
          </button>}
        </div>
      )}
    </section>
  );
}
