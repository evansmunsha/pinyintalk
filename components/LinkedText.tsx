import { LeavingLink } from "@/components/LeavingLink";
import { PinyinText } from "@/components/PinyinText";
import { splitLinks } from "@/lib/links";

// Shows words a person wrote. Links work only when the writer may share links (teachers and the admin).
// For everybody else a link is plain text and cannot be tapped. Always pass "links" from mayShareLinks.
export function LinkedText({ text, links }: { text: string; links: boolean }) {
  if (!links) return <PinyinText text={text} />;
  return (
    <>
      {splitLinks(text).map((part, index) => part.href
        ? <LeavingLink key={index} url={part.href}>{part.text}</LeavingLink>
        : <PinyinText key={index} text={part.text} />)}
    </>
  );
}
