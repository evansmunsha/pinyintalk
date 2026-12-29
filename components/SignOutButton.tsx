"use client";

import { LogOut } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { RowCard } from "@/components/RowCard";
import { clearOfflineCopies } from "@/lib/offline-copies";
import { forgetPhone } from "@/lib/phone-alerts-client";
import { HELP, T } from "@/lib/ui-text";

// Signing out also clears the pages this phone kept for times without internet, and stops its phone alerts.
// The drafts of forms on this phone are cleared too (lib/offline-copies.ts).
export function SignOutButton() {
  return (
    <form action={async () => { await forgetPhone(); await signOutAction(); }} onSubmit={() => { void clearOfflineCopies(); }} className="row-card-apart">
      <RowCard icon={LogOut} title={T.signOut} help={HELP.signOut} danger />
    </form>
  );
}
