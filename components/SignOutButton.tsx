"use client";

import { LogOut } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { clearOfflineCopies } from "@/lib/offline-copies";
import { forgetPhone } from "@/lib/phone-alerts-client";
import { HELP, T } from "@/lib/ui-text";

// The one Sign out button of the app, at the bottom of Settings, with one small line under it.
// Signing out also clears the pages this phone kept for times without internet, and stops its phone alerts.
// The drafts of forms on this phone are cleared too (lib/offline-copies.ts).
export function SignOutButton() {
  return (
    <form action={async () => { await forgetPhone(); await signOutAction(); }} onSubmit={() => { void clearOfflineCopies(); }} className="row-card-apart form-field">
      <button type="submit" className="button danger"><LogOut size={18} aria-hidden="true" /><Bi label={T.signOut} reportable={false} /></button>
      <Help label={HELP.signOut} />
    </form>
  );
}
