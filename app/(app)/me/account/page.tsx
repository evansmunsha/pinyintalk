import { redirect } from "next/navigation";

// This page moved into Settings. Old links still work.
export default function OldAccountPage() {
  redirect("/me/settings/account");
}
