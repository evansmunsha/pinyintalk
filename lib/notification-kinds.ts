import type { Label } from "@/lib/ui-text";

// The kinds of notifications a person can switch off under Settings, Notifications. No server code here.
// Messages from the admin and answers to applications always arrive, so they are not in this list.
export const NOTICE_KINDS = {
  reply: { py: "Yǒu rén huífù wǒ de tiězi", en: "Someone replies to my post" },
  teacher_answer: { py: "Lǎoshī huídá wǒ de tiězi", en: "A teacher answers my post" },
  like: { py: "Yǒu rén xǐhuan wǒ de tiězi", en: "Someone likes my post" },
  correction: { py: "Yǒu rén xiūzhèng wǒ de tiězi", en: "Someone suggests a correction" },
  follow_request: { py: "Yǒu rén xiǎng guānzhù wǒ", en: "Someone wants to follow me" },
  follow_accepted: { py: "Wǒ de guānzhù qǐngqiú tōngguò le", en: "My follow request was accepted" },
  followed_post: { py: "Wǒ guānzhù de rén fā le xīn tiězi", en: "A person I follow made a new post" },
  group_post: { py: "Wǒ de xiǎozǔ yǒu xīn tiězi", en: "New posts in my groups" },
} as const satisfies Record<string, Label>;

export type NoticeKind = keyof typeof NOTICE_KINDS;

// One line in the bell and on the Notifications page.
export type NoticeItem = { id: string; label: Label; /** For example "2 hours ago". */ time: string; href: string | null; unread: boolean };

// A quiet group is saved as "group:<group id>" in the same table.
export const groupMuteKind = (groupId: string) => `group:${groupId}`;

// The pinyin line above each message, chosen by the type in the database.
const PINYIN: Record<string, string> = {
  teacher_application_approved: "Lǎoshī shēnqǐng",
  teacher_application_rejected: "Lǎoshī shēnqǐng",
  teacher_application_more_information: "Lǎoshī shēnqǐng",
  post_reply: "Yǒu rén huífù le nǐ",
  mistake_report: "Yǒu rén xiūzhèng le nǐ de tiězi",
  admin_message: "Guǎnlǐyuán de xiāoxi",
  post_like: "Yǒu rén xǐhuan nǐ de tiězi",
  follow_request: "Yǒu rén xiǎng guānzhù nǐ",
  follow_accepted: "Nǐ de guānzhù qǐngqiú tōngguò le",
  followed_post: "Nǐ guānzhù de rén fā le xīn tiězi",
  group_post: "Nǐ de xiǎozǔ yǒu xīn tiězi",
};

export const noticeLabel = (type: string, message: string): Label => ({ py: PINYIN[type] ?? PINYIN.admin_message, en: message });

// Where a tap goes. Old notifications opened the Community page at one post. They now open the page of that post.
export function noticeLink(link: string | null): string | null {
  if (!link?.startsWith("/") || link.startsWith("//")) return null;
  return link.startsWith("/community#post-") ? `/community/posts/${link.slice("/community#post-".length)}` : link;
}
