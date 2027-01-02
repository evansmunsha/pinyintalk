import { Bi } from "@/components/Bi";
import type { Label } from "@/lib/ui-text";

// One short help line: pinyin on top, English below, in quiet grey. Used under headings and under form boxes.
// reportable={false} only when the line is inside a button or a link.
export function Help({ label, reportable = true }: { label: Label; reportable?: boolean }) {
  return <span className="help-line"><Bi label={label} reportable={reportable} /></span>;
}
