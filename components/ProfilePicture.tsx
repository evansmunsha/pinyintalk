"use client";

import Image from "next/image";
import { useState } from "react";
import { Dialog } from "@/components/Dialog";
import { UserAvatar } from "@/components/UserAvatar";

// The picture at the top of a public profile. A tap opens it large in the app popup.
// Without a picture (or when the viewer may not see it, see lib/privacy.ts) there is nothing to open.
export function ProfilePicture({ name, imageUrl, size }: { name: string; imageUrl: string | null; size: number }) {
  const [open, setOpen] = useState(false);
  if (!imageUrl) return <UserAvatar name={name} imageUrl={null} size={size} />;
  return (
    <>
      <button type="button" className="profile-picture-button" aria-label={`See the picture of ${name}`} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <UserAvatar name={name} imageUrl={imageUrl} size={size} />
      </button>
      {open && (
        <Dialog title={{ py: "Zhàopiàn", en: name }} onClose={() => setOpen(false)} reportable={false}>
          <Image src={imageUrl} alt={name} width={512} height={512} unoptimized className="profile-picture-large" />
        </Dialog>
      )}
    </>
  );
}
