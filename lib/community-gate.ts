import "server-only";
import { isMistakeReportAdmin } from "@/lib/admin";
import { adultState } from "@/lib/adult";
import { emailRule } from "@/lib/email-check";
import { GATE } from "@/lib/gate";

// The one check before a person does anything other people can see or get: posts, replies, comments, likes, voice messages,
// private messages, invitations, follows and reports. It gives the message to send back, or null when all is fine.
// Call it before anything is saved. Reading, listening, practising and taking something back always work.
export async function communityProblem(userId: string): Promise<string | null> {
  const [adult, email] = await Promise.all([adultState(userId), emailRule(userId)]);
  if (adult === "ask" && !(await isMistakeReportAdmin(userId))) return GATE.adult.en;
  return email.blocked ? GATE.email.en : null;
}
