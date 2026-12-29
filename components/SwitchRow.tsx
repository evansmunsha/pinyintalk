import { Bi } from "@/components/Bi";
import type { Label } from "@/lib/ui-text";

// One row with words on the left and an on/off switch on the right. All switches in Settings use it.
export function SwitchRow({ label, on, disabled, onChange }: { label: Label; on: boolean; disabled: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left">
      <Bi label={label} reportable={false} />
      <span className="flex shrink-0 items-center gap-2" aria-hidden="true">
        <span className="text-small font-bold">{on ? "ON" : "OFF"}</span>
        <span className="pt-switch-track" data-state={on ? "on" : "off"}><span className="pt-switch-thumb" /></span>
      </span>
    </button>
  );
}
