"use client";

import type { ReactNode } from "react";
import { Bi } from "@/components/Bi";
import { showToast } from "@/lib/toast";
import { BLOCKED_NOTICE, type Label } from "@/lib/ui-text";

// Stands in the place of a button that cannot work because of a block, for example Reply or Follow.
// It looks switched off. A tap explains why. The server refuses the action too.
export function BlockedButton({ label, icon, notice = BLOCKED_NOTICE }: { label: Label; icon?: ReactNode; /** Other words for the explanation. */ notice?: Label }) {
  return (
    <button type="button" className="button button--blocked" aria-disabled="true" onClick={() => showToast({ type: "error", ...notice })}>
      {icon}
      <Bi label={label} reportable={false} />
    </button>
  );
}
