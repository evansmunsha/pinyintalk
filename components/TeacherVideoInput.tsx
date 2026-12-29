"use client";

import { Bi } from "@/components/Bi";
import { VideoInput } from "@/components/VideoInput";
import { HELP } from "@/lib/ui-text";

const MAX_SECONDS = 120;

// The private application video. It says what to say, and lets the person record, watch, use or remove it.
export function TeacherVideoInput({ userId, value, onChange, onBusy }: { userId: string; value: string | null; onChange: (path: string | null) => void; onBusy: (busy: boolean) => void }) {
  return (
    <VideoInput
      title={{ py: "Shēnqǐng shìpín", en: "Your video" }}
      folder={`teacher-videos/${userId}/`}
      uploadUrl="/api/teacher/video"
      watchUrl="/api/teacher/draft/video"
      maxSeconds={MAX_SECONDS}
      maxMegabytes={100}
      limitHelp={HELP.videoLimit}
      value={value}
      onChange={(path) => onChange(path)}
      onBusy={onBusy}
      liveLabel={(seconds) => (seconds < MAX_SECONDS / 2 ? { py: "Xiànzài shuō Zhōngwén", en: "Speak Chinese now" } : { py: "Xiànzài shuō Yīngwén", en: "Now say the same thing in English" })}
    >
      <ul className="form-tips">
        <li><Bi label={{ py: "Yòng Zhōngwén shuōshuo nǐ de àihào, yì fēnzhōng", en: "Talk about your hobby in Chinese for one minute" }} reportable={false} /></li>
        <li><Bi label={{ py: "Ránhòu yòng Yīngwén zài shuō yí biàn", en: "Then say the same thing in English" }} reportable={false} /></li>
        <li><Bi label={{ py: "Zhǎo yí gè ānjìng, míngliàng de dìfang", en: "Sit in a quiet place with good light" }} reportable={false} /></li>
        <li><Bi label={{ py: "Bú yào shuō nǐ de dìzhǐ huò diànhuà", en: "Do not say your address or phone number" }} reportable={false} /></li>
      </ul>
    </VideoInput>
  );
}
