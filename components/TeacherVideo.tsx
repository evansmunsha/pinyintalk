"use client";

import { useState } from "react";
import { Bi } from "@/components/Bi";

// The private application video of one person. Use it only on the admin's teacher applications page.
// The server gives the video to nobody but the admin (see app/api/teacher/video/[userId]/route.ts).
export function TeacherVideo({ userId }: { userId: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="form-field">
      <Bi label={{ py: "Shēnqǐng shìpín", en: "Application video, only you can see it" }} reportable={false} />
      {failed
        ? <p role="alert" className="form-error">The video could not be played. Please reload the page.</p>
        : <video className="form-video" src={`/api/teacher/video/${encodeURIComponent(userId)}`} controls preload="none" playsInline controlsList="nodownload" onError={() => setFailed(true)} />}
      <ul className="form-tips">
        <li><Bi label={{ py: "Zhōngwén bùfen", en: "Chinese part: about the first minute" }} reportable={false} /></li>
        <li><Bi label={{ py: "Yīngwén bùfen", en: "English part: about the second minute, the same thing in English" }} reportable={false} /></li>
      </ul>
    </div>
  );
}
