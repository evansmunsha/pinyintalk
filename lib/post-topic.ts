import { personKind } from "@/lib/person-kind";
import { COMMUNITY_LEVEL_LABELS, type Label } from "@/lib/ui-text";

// SWITCHED OFF FOR NOW. The topics of community posts (For beginners, Tones, Travel) are not needed yet.
// This is the only switch. Write true to bring everything back:
//   - the topic buttons in the new post box (components/AskQuestion.tsx)
//   - saving the topic of a new post (topicToSave)
//   - the topic line on posts, also on old posts (postTopic)
// While it is false no topic is saved or shown. Old posts keep their saved topic in the database.
//
// The rule for when it is on: a topic must never repeat what is already on the post.
//   - It is one tiny grey line "Topic: …" (.topic-line in app/globals.css), never in a tone colour.
//   - The word is "For beginners", never "Beginner", because "Beginner" is a badge of a person.
//   - It is hidden when it says the same as the badge of the author or the name of the group.
export const TOPIC_TAGS_ON: boolean = false;

// How the topic is saved in the "level" field of the post:
//   ""                  no topic
//   "tones", "travel"   clearly chosen, now and in old posts
//   "beginner-chosen"   For beginners, chosen by the person
//   "beginner"          an old post. Beginner was chosen for everybody by itself then, so it is never shown.

// Beginner is hidden on every post made before this day.
const BEGINNER_TAG_SINCE = new Date("2026-12-29T00:00:00Z");

// Turns the button a person tapped into the value that is saved. While topics are off, nothing is saved.
export function topicToSave(topic: string): string {
  if (!TOPIC_TAGS_ON) return "";
  return topic === "beginner" ? "beginner-chosen" : topic;
}

// Gives the topic line to show on a post, or null for no line.
export function postTopic(level: string, createdAt: Date, author: { role: string; nativeSpeaker: boolean }, groupName = ""): Label | null {
  if (!TOPIC_TAGS_ON) return null;
  const topic = level === "beginner-chosen" ? "beginner" : level;
  if (level === "beginner" || !(topic in COMMUNITY_LEVEL_LABELS)) return null;
  // The badge beside the name already says Beginner.
  if (topic === "beginner" && (createdAt < BEGINNER_TAG_SINCE || personKind(author.role, author.nativeSpeaker) === "beginner")) return null;
  // The name of the group already says it, for example the group "Travel Chinese".
  if (groupName.toLowerCase().includes(topic)) return null;
  const { py, en } = COMMUNITY_LEVEL_LABELS[topic];
  return { py: `Zhǔtí: ${py}`, en: `Topic: ${en}` };
}
