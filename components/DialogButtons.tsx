import { Bi } from "@/components/Bi";
import { PROFILE, T } from "@/lib/ui-text";

// Cancel and send buttons used at the bottom of popup forms.
export function DialogButtons({ pending, label, onCancel, disabled = false }: {
  pending: boolean;
  label: { py: string; en: string };
  onCancel: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="app-dialog-actions">
      <button type="button" className="button" disabled={pending} onClick={onCancel}><Bi label={T.cancel} reportable={false} /></button>
      <button type="submit" className="button primary" disabled={pending || disabled}><Bi label={pending ? PROFILE.sending : label} reportable={false} /></button>
    </div>
  );
}
