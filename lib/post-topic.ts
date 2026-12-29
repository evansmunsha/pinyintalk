import { personKind } from "@/lib/person-kind";
import { COMMUNITY_LEVEL_LABELS, type Label } from "@/lib/ui-text";

// The topic tag of a community post (Beginner, Tones, Travel). It is optional.
// It is saved in the "level" field of the post:
//   ""                  no topic was chosen
//   "tones", "travel"   clearly chosen, now and in old posts
//   "beginner-chosen"   Beginner, chosen by the person
//   "beginner"          an old post. Beginner was chosen for everybody by itself then, so it is never shown.

// Beginner is hidden on every post made before this day.
const BEGINNER_TAG_SINCE = new Date("2026-12-29T00:00:00Z");

// Turns the button a person tapped into the value that is saved.
export const topicToSave = (topic: string) => (topic === "beginner" ? "beginner-chosen" : topic);

// Gives the tag to show under a post, or null for no tag.
export function postTopic(level: string, createdAt: Date, author: { role: string; nativeSpeaker: boolean }): Label | null {
  if (level === "tones" || level === "travel") return COMMUNITY_LEVEL_LABELS[level];
  if (level !== "beginner-chosen" || createdAt < BEGINNER_TAG_SINCE) return null;
  // The badge beside the name already says Beginner, so the tag would say the same word twice.
  return personKind(author.role, author.nativeSpeaker) === "beginner" ? null : COMMUNITY_LEVEL_LABELS.beginner;
}
