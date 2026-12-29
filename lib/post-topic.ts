import { COMMUNITY_LEVEL_LABELS, type Label } from "@/lib/ui-text";

// The topic tag of a community post (Beginner, Tones, Travel). It is optional.
// It is saved in the "level" field of the post:
//   ""                  no topic was chosen
//   "tones", "travel"   clearly chosen, now and in old posts
//   "beginner-chosen"   Beginner, chosen by the person
//   "beginner"          an old post. Beginner was chosen for everybody by itself then, so we cannot be sure.

// Turns the button a person tapped into the value that is saved.
export const topicToSave = (topic: string) => (topic === "beginner" ? "beginner-chosen" : topic);

// Gives the tag to show under a post, or null for no tag.
export function postTopic(level: string, author: { role: string; nativeSpeaker: boolean; isAdmin: boolean }): Label | null {
  if (level === "tones" || level === "travel") return COMMUNITY_LEVEL_LABELS[level];
  if (level !== "beginner" && level !== "beginner-chosen") return null;
  const hasRoleBadge = author.role === "teacher" || author.nativeSpeaker;
  // An old "beginner" on a post by a teacher, native speaker or the admin was not their choice.
  if (level === "beginner" && (hasRoleBadge || author.isAdmin)) return null;
  // The badge beside the name already says Beginner, so the tag would say the same word twice.
  const badgeSaysBeginner = !hasRoleBadge && author.role !== "learner" && author.role !== "advanced";
  return badgeSaysBeginner ? null : COMMUNITY_LEVEL_LABELS.beginner;
}
