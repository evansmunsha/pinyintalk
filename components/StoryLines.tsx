import { Pair } from "@/components/pair";
import type { Label } from "@/lib/ui-text";

// One paragraph of the story in short lines: pinyin on top, English directly below. Easy to read on a small phone.
export function StoryLines({ lines }: { lines: Label[] }) {
  return <div className="story-lines">{lines.map((line) => <Pair key={line.en} py={line.py} en={line.en} reportable={false} />)}</div>;
}
