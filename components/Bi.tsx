import { errorLabel, type Label } from "@/lib/ui-text";
import { GateNotice } from "@/components/GateNotice";
import { Pair } from "@/components/pair";
import { gateKind } from "@/lib/gate";

// Pinyin on top (larger), English meaning underneath (smaller). Size follows the parent text size.
export function Bi({
  label,
  align = "start",
  className = "",
  reportable = true,
  reportTarget,
}: {
  label: Label;
  align?: "center" | "start" | "end";
  className?: string;
  reportable?: boolean;
  reportTarget?: { type: "post_owner"; targetId: string };
}) {
  return (
    <Pair
      py={label.py}
      en={label.en}
      align={align}
      className={className}
      reportable={reportable}
      reportTarget={reportTarget}
    />
  );
}

// Error message with a pinyin headline and the English reason beneath.
export function ErrorBox({ message }: { message: string }) {
  if (!message) return null;
  // "Confirm your email first" and "Are you 18?" open the shared popup, not a red line.
  if (gateKind(message)) return <GateNotice message={message} />;
  return (
    <div role="alert" className="bg-red-50 px-4 py-3 text-red-800" style={{ borderRadius: "8px" }}>
      <Bi label={errorLabel(message)} align="start" />
    </div>
  );
}
