import { Bi } from "@/components/Bi";
import { T } from "@/lib/ui-text";
import type { RecorderState } from "@/lib/useRecorder";

// A friendly message when the microphone cannot be used. Shown at every place where people record.
export function MicProblem({ state }: { state: RecorderState }) {
  if (state !== "blocked" && state !== "error") return null;
  return (
    <div className="app-quote form-stack" role="alert">
      <Bi label={state === "blocked" ? T.micBlocked : T.micFailed} align="start" reportable={false} />
      {state === "blocked" && (
        <ul className="form-tips">
          <li><Bi label={{ py: "Android: diǎn wǎngzhǐ pángbiān de túbiāo, zài diǎn “Quánxiàn”, yǔnxǔ màikèfēng", en: "Android: tap the icon by the address, then Permissions, then allow Microphone" }} reportable={false} /></li>
          <li><Bi label={{ py: "iPhone: shèzhì, Safari, màikèfēng, xuǎn “Yǔnxǔ”", en: "iPhone: Settings, Safari, Microphone, choose Allow" }} reportable={false} /></li>
        </ul>
      )}
    </div>
  );
}
