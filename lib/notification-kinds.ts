import type { Label } from "@/lib/ui-text";

// The kinds of notifications a person can switch off under Settings, Notifications. No server code here.
// Messages from the admin and answers to applications always arrive, so they are not in this list.
export const NOTICE_KINDS = {
  reply: { py: "Yǒu rén huífù wǒ huò wǒ de tiězi", en: "Someone replies to me or my post" },
  teacher_answer: { py: "Lǎoshī huídá wǒ huò wǒ de tiězi", en: "A teacher answers me or my post" },
  like: { py: "Yǒu rén xǐhuan wǒ de tiězi huò huífù", en: "Someone likes my post or reply" },
  correction: { py: "Yǒu rén xiūzhèng wǒ de tiězi", en: "Someone suggests a correction" },
  follow_request: { py: "Yǒu rén xiǎng guānzhù wǒ", en: "Someone wants to follow me" },
  follow_accepted: { py: "Wǒ de guānzhù qǐngqiú tōngguò le", en: "My follow request was accepted" },
  followed_post: { py: "Wǒ guānzhù de rén fā le xīn tiězi", en: "A person I follow made a new post" },
  group_post: { py: "Wǒ de xiǎozǔ yǒu xīn tiězi", en: "New posts in my groups" },
  chat_invitation: { py: "Yǒu rén yāoqǐng wǒ liáotiān", en: "Someone invites me to a private chat" },
  message: { py: "Wǒ yǒu xīn sīxìn", en: "New private messages" },
  followed_video: { py: "Wǒ guānzhù de lǎoshī fā le xīn shìpín", en: "A teacher I follow posted a video" },
  video_like: { py: "Yǒu rén xǐhuan wǒ de shìpín huò pínglùn", en: "Someone likes my video or comment" },
  video_comment: { py: "Shìpín xiàmian de pínglùn hé huífù", en: "Comments on my videos, and answers to my comments" },
} as const satisfies Record<string, Label>;

export type NoticeKind = keyof typeof NOTICE_KINDS;

// One line in the bell and on the Notifications page.
export type NoticeItem = { id: string; label: Label; /** For example "2 hours ago". */ time: Label; href: string | null; unread: boolean; /** On a line about many likes: what was liked, to open the list of names. */ likes?: { kind: LikeKind; id: string } };

// What can be liked. All likes on one thing are one line in the bell, with this key.
export const LIKE_KINDS = ["post", "reply", "video", "comment"] as const;
export type LikeKind = (typeof LIKE_KINDS)[number];
const LIKE_KEYS: Record<LikeKind, string> = { post: "like", reply: "reply-like", video: "video-like", comment: "comment-like" };
export const likeKey = (kind: LikeKind, id: string) => `${LIKE_KEYS[kind]}:${id}`;

// Reads the key again. Null when the line is not about likes.
export function likedThing(key: string | null): { kind: LikeKind; id: string } | null {
  const [start, id] = key?.split(":") ?? [];
  const kind = LIKE_KINDS.find((item) => LIKE_KEYS[item] === start);
  return kind && id ? { kind, id } : null;
}

// "Ann liked", "Ann and Ben liked", "Ann, Ben and Cem liked", "Ann, Ben and 5 others liked". The newest name is first.
export function likeWords(names: string[], count: number, kind: LikeKind): string {
  const who = count > 3 ? `${names[0]}, ${names[1]} and ${count - 2} others` : names.length < 2 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
  return `${who} liked your ${kind}.`;
}

/** The switch "Email me when someone follows me". It is not a kind of line in the bell, so it is not in NOTICE_KINDS. */
export const FOLLOW_EMAIL_KIND = "follow_email";

// A quiet group is saved as "group:<group id>" in the same table.
export const groupMuteKind = (groupId: string) => `group:${groupId}`;

// All messages of one person are one line in the bell.
export const messageKey = (senderId: string) => `message:${senderId}`;

// One waiting invitation of one person is one line in the bell.
export const invitationKey = (senderId: string) => `invitation:${senderId}`;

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
  private_message: "Nǐ yǒu xīn xiāoxi",
  followed_video: "Lǎoshī fā le xīn shìpín",
  video_like: "Yǒu rén xǐhuan nǐ de shìpín",
  video_comment: "Shìpín yǒu xīn pínglùn",
  chat_invitation: "Yǒu rén yāoqǐng nǐ liáotiān",
};

// Likes on replies and comments use the same two types as posts and videos. The words say which one it is.
const pinyinOf = (type: string, message: string) =>
  type === "post_like" && message.endsWith("liked your reply.") ? "Yǒu rén xǐhuan nǐ de huífù"
    : type === "video_like" && message.endsWith("liked your comment.") ? "Yǒu rén xǐhuan nǐ de pínglùn"
      : PINYIN[type] ?? PINYIN.admin_message;

export const noticeLabel = (type: string, message: string): Label => ({ py: pinyinOf(type, message), en: message });

// The words of a phone alert: a short pinyin start and one English line. Other people may see the phone,
// so private things (messages, words of the admin, corrections) are never shown there.
const PRIVATE_WORDS: Record<string, string> = {
  private_message: "You have a new message.",
  admin_message: "You have a message from the admin.",
  mistake_report: "Someone suggested a correction for your post.",
  teacher_application_approved: "There is an answer to your teacher application.",
  teacher_application_rejected: "There is an answer to your teacher application.",
  teacher_application_more_information: "There is an answer to your teacher application.",
};
export const alertWords = (type: string, message: string): string => `${pinyinOf(type, message)} · ${(PRIVATE_WORDS[type] ?? message).slice(0, 140)}`;

// Where a tap goes. Old notifications opened the Community page at one post. They now open the page of that post.
export function noticeLink(link: string | null): string | null {
  if (!link?.startsWith("/") || link.startsWith("//")) return null;
  return link.startsWith("/community#post-") ? `/community/posts/${link.slice("/community#post-".length)}` : link;
}
