import { redirect } from "next/navigation";

// This page moved into Settings. Old links and notifications still work.
export default function OldTeacherApplicationPage() {
  redirect("/me/settings/teaching");
}
