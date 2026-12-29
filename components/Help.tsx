import { Bi } from "@/components/Bi";
import type { Label } from "@/lib/ui-text";

// One short help line: pinyin on top, English below, in quiet grey. Used under headings and under form boxes.
export function Help({ label }: { label: Label }) {
  return <span className="help-line"><Bi label={label} reportable={false} /></span>;
}
