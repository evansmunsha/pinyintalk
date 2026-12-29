"use client";

import { LogOut } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { Bi } from "@/components/Bi";
import { clearOfflineCopies } from "@/lib/offline-copies";
import { T } from "@/lib/ui-text";

// Signing out also clears the pages this phone kept for times without internet.
export function SignOutButton() {
  return (
    <form action={signOutAction} onSubmit={() => { void clearOfflineCopies(); }}>
      <button type="submit" className="button me-big">
        <LogOut size={16} aria-hidden="true" />
        <Bi label={T.signOut} reportable={false} />
      </button>
    </form>
  );
}
