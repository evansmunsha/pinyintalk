import { Bi } from "@/components/Bi";
import { UserAvatar } from "@/components/UserAvatar";
import { T } from "@/lib/ui-text";

// The name line on top of every message of Mei.
export function MeiName() {
  return <span className="mei-name"><UserAvatar name="Mei" imageUrl={null} size={24} /><Bi label={{ py: "Mei", en: "" }} align="start" reportable={false} /></span>;
}

// The message of Mei while she thinks. Her answer comes in the same place.
// People who asked for less movement see only the words, without the dots.
export function MeiThinking() {
  return (
    <div className="chat-bubble" data-mei="" role="status">
      <MeiName />
      <span className="mei-thinking">
        <span className="mei-dots" aria-hidden="true"><span /><span /><span /></span>
        <Bi label={T.thinking} align="start" reportable={false} />
      </span>
    </div>
  );
}
