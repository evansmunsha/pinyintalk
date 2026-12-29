import Link from "next/link";
import { SquarePen } from "lucide-react";
import type { ReactNode } from "react";
import { Bi } from "@/components/Bi";
import { messagesLeft, T } from "@/lib/ui-text";

// The one slim row on top of the chat with Mei: the title and the tabs (children), how many messages are left, and New conversation.
// On a phone New conversation is only the icon. The words show where there is room.
export function ChatHead({ children, remaining, newHref, onNew }: { children: ReactNode; remaining: number; newHref: string; onNew: () => void }) {
  return (
    <div className="chat-head">
      {children}
      <span className="chat-count" title={messagesLeft(remaining).en}><Bi label={{ py: `Hái yǒu ${remaining}`, en: `${remaining} left` }} align="end" reportable={false} /></span>
      <Link href={newHref} onClick={onNew} className="button chat-new" aria-label={T.newConversation.en} title={T.newConversation.en}>
        <SquarePen size={18} aria-hidden="true" />
        <span className="chat-new-words"><Bi label={T.newConversation} reportable={false} /></span>
      </Link>
    </div>
  );
}
