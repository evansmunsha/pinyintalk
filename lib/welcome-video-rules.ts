import type { Label } from "@/lib/ui-text";

// The words and numbers for the welcome videos. No server code here, so the forms can use them too.
// The one list of all places, in the order the admin sees them. "where" says exactly where on the screen the video shows, "title" is the
// title the form suggests, and "built" is true when the app has the place today. To add a place: a line here, and its card on the page.
// The keys are saved in the database, so never change them.
type PlaceInfo = { name: Label; where: Label; title: Label; built: boolean };
export const WELCOME_PLACES = {
  landing: {
    name: { py: "Shǒuyè (gěi fǎngkè)", en: "First page, for visitors" },
    where: { py: "Zài shǒuyè shàngmiàn, yí gè xiǎo ànniǔ", en: "On the first page, before people sign in: the small button “Watch why I built this”." },
    title: { py: "Wǒ wèishénme zuò Pinyin Talk", en: "Why I built Pinyin Talk" }, built: true,
  },
  welcome: {
    name: { py: "Zhùcè yǐhòu", en: "The welcome page after sign up" },
    where: { py: "Zhùcè yǐhòu de dì yī yè, zài zuì shàngmiàn", en: "The first page after a person makes an account, a small card near the top." },
    title: { py: "Huānyíng nǐ! Dì yī bù", en: "Welcome! Your first step" }, built: true,
  },
  mei: {
    name: { py: "Mei de yèmiàn", en: "The Mei page, the first time" },
    where: { py: "Mei yèmiàn, zài liáotiān kāishǐ yǐqián", en: "On the Mei page, tab Talk, while there is no message yet." },
    title: { py: "Zěnme gēn Mei shuōhuà", en: "How to talk with Mei" }, built: true,
  },
  sayit: {
    name: { py: "Shuō yi shuō", en: "The Say it tab" },
    where: { py: "Mei yèmiàn, Say it, zài nǐ shuōhuà yǐqián", en: "On the Mei page, tab Say it, before the person speaks." },
    title: { py: "Kànkan nǐ shuō le shénme", en: "See what you said" }, built: true,
  },
  review: {
    name: { py: "Fùxí yèmiàn", en: "The Review page" },
    where: { py: "Fùxí yèmiàn, zài zuì shàngmiàn", en: "On the Review page, a small card at the top." },
    title: { py: "Wèishénme yào fùxí", en: "Why we review" }, built: true,
  },
  community: {
    name: { py: "Shèqū, zài tiězi zhōngjiān", en: "Community, between the posts" },
    where: { py: "Shèqū, zài dì sān gè tiězi hòumiàn", en: "In Community, after the third post." },
    title: { py: "Huānyíng lái dào shèqū", en: "Welcome to the community" }, built: true,
  },
  flag: {
    name: { py: "Xiǎo qízi", en: "The little flag" },
    where: { py: "Zài shèqū lǐ, hé zài Shèzhì, Fǎnkuì hé bāngzhù", en: "In Community, further down between the posts, and in Settings, Feedback and help." },
    title: { py: "Xiǎo qízi shì shénme?", en: "What is the little flag?" }, built: true,
  },
  starthere: {
    name: { py: "Cóng zhèlǐ kāishǐ", en: "Start here, on the home page" },
    where: { py: "Zhǔyè, zài nǐ hǎo xiàmiàn", en: "On the home page after sign in, a small card near the top." },
    title: { py: "Cóng zhèlǐ kāishǐ", en: "Start here" }, built: true,
  },
} as const satisfies Record<string, PlaceInfo>;
export type WelcomePlace = keyof typeof WELCOME_PLACES;
export const WELCOME_PLACE_KEYS = Object.keys(WELCOME_PLACES) as [WelcomePlace, ...WelcomePlace[]];
/** A place of an old video that the list does not know falls back to the first page. */
export const placeOf = (key: string): WelcomePlace => (key in WELCOME_PLACES ? (key as WelcomePlace) : "landing");
export const WELCOME_TITLE_MAX = 80;
export const CAPTIONS_MAX = 20_000;

// Said under every welcome video, so nobody thinks that a real person was filmed.
export const MADE_WITH_AI: Label = { py: "Zhè shì zuòzhě de xūnǐ xíngxiàng, yòng AI zuò de", en: "An avatar of the owner, made with AI" };

// What the pages need to show and play one video.
export type WelcomeVideoItem = { id: string; title: Label; length: string; thumb: string | null; captions: boolean };

// Why a caption file cannot be used, or null when it is fine.
export function captionsProblem(text: string): string | null {
  if (!/^\uFEFF?WEBVTT(?:[ \t\r\n]|$)/.test(text)) return "This is not a WebVTT file. Its first line must be WEBVTT.";
  if (text.length > CAPTIONS_MAX) return "This caption file is too long.";
  if (/[\u3400-\u9fff]/.test(text)) return "Please use pinyin in the captions, not Chinese characters.";
  if (!/-->/.test(text)) return "There are no lines with times in this file.";
  return null;
}
