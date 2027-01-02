"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { Bi, ErrorBox } from "@/components/Bi";
import { Help } from "@/components/Help";
import { PICTURE, type Label } from "@/lib/ui-text";

const TYPES = ["image/jpeg", "image/png", "image/webp"];

// Chooses one picture and shows it. Nothing is sent here: the form around it sends the file (lib/send-picture.ts).
export function PicturePicker({ shape, file, onFile, current = null, help = PICTURE.limits }: {
  /** "cover" shows it cut like the cover of a group, "post" shows the whole picture. */
  shape: "cover" | "post";
  file: File | null;
  onFile: (file: File) => void;
  /** The picture that is saved now. */
  current?: string | null;
  help?: Label;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);
  const [error, setError] = useState("");
  // The browser forgets the old preview when a new one comes or the form closes.
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  function choose(event: React.ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0];
    event.target.value = "";
    if (!next) return;
    if (!TYPES.includes(next.type) || next.size > 2 * 1024 * 1024) return setError("Choose a JPG, PNG, or WebP picture up to 2 MB.");
    setError("");
    setPreview({ file: next, url: URL.createObjectURL(next) });
    onFile(next);
  }

  const shown = file && preview?.file === file ? preview.url : current;
  return (
    <div className="form-field">
      {shown && (
        <span className={shape === "cover" ? "group-cover group-cover--banner" : "picture-preview"}>
          <Image src={shown} alt="The picture you chose" width={1200} height={400} unoptimized />
        </span>
      )}
      <button type="button" className="button" onClick={() => input.current?.click()}>
        <ImagePlus size={18} aria-hidden="true" />
        <Bi label={shown ? PICTURE.other : PICTURE.choose} reportable={false} />
      </button>
      <input ref={input} type="file" hidden accept={TYPES.join(",")} aria-label="Choose a picture" onChange={choose} />
      <Help label={help} />
      <ErrorBox message={error} />
    </div>
  );
}
