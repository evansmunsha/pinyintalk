import "server-only";
import { startOfDay } from "@/lib/app-day";
import { EMAIL_GRACE_DAYS, UNDER_AGE_DAYS } from "@/lib/config";
import { emailsReady } from "@/lib/email";
import { paymentMode, paymentSettings } from "@/lib/payments";
import { PLANS, PLUS_FOR_SALE } from "@/lib/plans";
import prisma from "@/lib/prisma";
import type { Label } from "@/lib/ui-text";

// The list behind Admin room, Setup check. It only says set or missing, and never shows a value.
// A new setting or a new table must be added here, in .env.example and in PROGRESS.md.

export type SetupItem = {
  name: string;
  /** "empty" is a setting that may stay empty. */
  state: "ok" | "missing" | "wrong" | "empty";
  /** True when the app cannot work without it. */
  must: boolean;
  /** What it is for, and what stops working without it. */
  about: Label;
};

const filled = (...values: Array<string | undefined>) => values.some((value) => Boolean(value?.trim()));

// The address must be the real one: https, with www, and no slash at the end.
function address(value: string | undefined): SetupItem["state"] {
  if (!filled(value)) return "missing";
  return value!.trim() === "https://www.pinyintalk.com" ? "ok" : "wrong";
}

// The three states of the email rule, in plain words.
function emailNow(value: string | undefined): string {
  if (!emailsReady()) return "Now: nobody is blocked, because emails are not set up yet (RESEND_API_KEY and EMAIL_FROM).";
  if (value?.trim().toLowerCase() === "false") return "Now: off. A banner asks people to confirm their email, and nobody is blocked. Delete this setting to switch the rule on.";
  return "Now: on. New people must confirm their email before they post, like, write or follow. To switch it off, write false.";
}

// Reads the settings of the running app. Settings that start with NEXT_PUBLIC_ are fixed when the app is built, so they need a redeploy.
// "plans" and "plus" are the two switches on the page Plans preview. While they are off, an empty payment setting is fine.
export function settingsCheck(plans: boolean, plus: boolean): SetupItem[] {
  const env = process.env;
  const item = (name: string, state: boolean | SetupItem["state"], must: boolean, py: string, en: string): SetupItem =>
    ({ name, state: state === true ? "ok" : state === false ? "missing" : state, must, about: { py, en } });
  return [
    item("DATABASE_URL", filled(env.DATABASE_URL), true, "Shùjùkù", "The database. Without it nothing works."),
    item("NEXTAUTH_SECRET", filled(env.NEXTAUTH_SECRET, env.AUTH_SECRET), true, "Bǎohù dēnglù", "Protects sign in. Without it nobody can sign in."),
    item("NEXTAUTH_URL", address(env.NEXTAUTH_URL ?? env.AUTH_URL), true, "Dēnglù yòng de wǎngzhǐ", "The address for sign in: https://www.pinyintalk.com"),
    item("NEXT_PUBLIC_SITE_URL", address(process.env.NEXT_PUBLIC_SITE_URL), true, "Liànjiē yòng de wǎngzhǐ", "The address in emails and shared links: https://www.pinyintalk.com"),
    item("GEMINI_API_KEY", filled(env.GEMINI_API_KEY), true, "Mei hé shēngyīn", "Mei, voices and stories. Without it they do not work."),
    item("ADMIN_EMAIL", filled(env.ADMIN_EMAIL), true, "Guǎnlǐyuán de yóuxiāng", "The email of the admin. Without it nobody can open this room."),
    item("PROFILE_READ_WRITE_TOKEN", filled(env.PROFILE_READ_WRITE_TOKEN, env.PROFILE_BLOB_READ_WRITE_TOKEN), true, "Gèrén zhàopiàn", "The store for profile pictures. Without it nobody can add a picture."),
    item("AUDIO_READ_WRITE_TOKEN", filled(env.AUDIO_READ_WRITE_TOKEN, env.AUDIO_BLOB_READ_WRITE_TOKEN), true, "Lùyīn", "The store for voices. Without it voice notes and saved clips do not work."),
    item("RESEND_API_KEY", filled(env.RESEND_API_KEY), false, "Fā yóujiàn", "Sends emails. Without it nobody can reset a forgotten password."),
    item("EMAIL_FROM", filled(env.EMAIL_FROM), false, "Yóujiàn de fāsòng rén", "The sender of the emails. Without it no email is sent."),
    item("VIDEO_READ_WRITE_TOKEN", filled(env.VIDEO_READ_WRITE_TOKEN), false, "Shēnqǐng shìpín", "The store for application videos. Your welcome videos are there too. Without it the video part of the teacher form and the welcome videos are hidden."),
    item("TEACHING_VIDEO_READ_WRITE_TOKEN", filled(env.TEACHING_VIDEO_READ_WRITE_TOKEN), false, "Jiāoxué shìpín", "The store for teaching videos. Without it teachers cannot post videos."),
    item("NEXT_PUBLIC_VAPID_PUBLIC_KEY", filled(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY), false, "Shǒujī tíxǐng", "Phone alerts, the public key. Without it phone alerts are hidden."),
    item("VAPID_PRIVATE_KEY", filled(env.VAPID_PRIVATE_KEY), false, "Shǒujī tíxǐng", "Phone alerts, the private key. Without it phone alerts are hidden."),
    item("VAPID_SUBJECT", filled(env.VAPID_SUBJECT), false, "Shǒujī tíxǐng", "Phone alerts, your contact: mailto: and an email. Without it phone alerts are hidden."),
    item("CRON_SECRET", filled(env.CRON_SECRET), false, "Měi tiān de zìdòng gōngzuò", `The secret of the daily job. It removes accounts locked for ${UNDER_AGE_DAYS} days (under 18), and sends emails about new followers that had to wait. Any long random text without spaces. Without it no account is removed.`),
    item("NEXT_PUBLIC_CONTACT_EMAIL", filled(process.env.NEXT_PUBLIC_CONTACT_EMAIL) ? "ok" : "empty", false, "Liánxì yóuxiāng", "The email people can write to. When it is empty, hello@pinyintalk.com is shown."),
    item("EMAIL_CHECK_REQUIRED", filled(env.EMAIL_CHECK_REQUIRED) ? "ok" : "empty", false, "Bìxū quèrèn yóuxiāng", emailNow(env.EMAIL_CHECK_REQUIRED)),
    item("EMAIL_CHECK_FROM", !filled(env.EMAIL_CHECK_FROM) ? "empty" : startOfDay(env.EMAIL_CHECK_FROM!.trim()) ? "ok" : "wrong", false, "Cóng nǎ tiān kāishǐ", `The day the email rule starts, like 2026-12-30. Accounts made before it get ${EMAIL_GRACE_DAYS} days to confirm their email. When it is empty, older accounts are only asked.`),
    ...paymentSettings().map(({ name, set, plan }) => {
      const needed = plans && (plan !== "plus" || (plus && PLUS_FOR_SALE));
      const about = plan ? `Payments: a price id of ${PLANS[plan].name.en}. The amount must be the same as in the app.`
        : name.endsWith("SECRET_KEY") ? `Payments: the secret key.${paymentMode() === "test" ? " Now: test mode, no real money moves." : ""}` : "Payments: the secret that proves an event is real.";
      return item(name, set ? "ok" : needed ? "missing" : "empty", false, "Fùkuǎn", `${about}${set || needed ? "" : " Not needed yet."}`);
    }),
  ];
}

// The newest tables, columns and choices. When one is not there, the database push was not done yet.
const TABLES = [
  "NativeSpeakerRequest", "Feedback", "NotificationMute", "PostLike", "FollowRequest",
  "TeacherDraft", "TeacherPermission", "TeachingVideo", "TeachingVideoLike", "TeachingVideoReport", "PushPhone", "SeenCard",
  "TeachingVideoExtra", "TeachingVideoComment", "TeachingVideoCommentLike", "TeachingVideoCommentReport", "ReplyLike", "SoundCheck", "ProfileVisibility", "TeachingVideoCommentAnswer", "SayItEntry", "WordMeaning", "AgeAppeal", "WelcomeVideo", "WelcomeVideoHide", "Subscription", "PaymentEvent",
  "FollowEmail", "Quiz", "QuizAnswer", "PostExtra",
];
const COLUMNS = ["User.privateProfile", "User.hidePicture", "Notification.groupKey", "Notification.groupCount", "Feedback.showName", "TeachingVideoComment.replyToId", "TeacherResponse.replyToId", "User.adultConfirmedAt", "User.underageAt", "User.underageReason", "CommunityGroup.coverUrl", "CommunityGroup.coverAlt"];
const NOTICE_KINDS = ["post_like", "follow_request", "follow_accepted", "followed_post", "group_post", "followed_video", "video_like", "private_message", "chat_invitation", "video_comment"];

// What is missing in the database. An empty list means ready. null means the database did not answer.
export async function missingInDatabase(): Promise<string[] | null> {
  try {
    const [columns, kinds] = await Promise.all([
      prisma.$queryRaw<Array<{ table_name: string; column_name: string }>>`
        SELECT table_name::text AS table_name, column_name::text AS column_name
        FROM information_schema.columns WHERE table_schema = current_schema()`,
      prisma.$queryRaw<Array<{ label: string }>>`
        SELECT e.enumlabel::text AS label FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'NotificationType'`,
    ]);
    const tables = new Set(columns.map((row) => row.table_name));
    const known = new Set(columns.map((row) => `${row.table_name}.${row.column_name}`));
    const labels = new Set(kinds.map((row) => row.label));
    return [
      ...TABLES.filter((name) => !tables.has(name)),
      ...COLUMNS.filter((name) => tables.has(name.split(".")[0]) && !known.has(name)),
      ...NOTICE_KINDS.filter((name) => !labels.has(name)).map((name) => `NotificationType.${name}`),
    ];
  } catch (error) {
    console.error("[setup] the database could not be checked:", error);
    return null;
  }
}
