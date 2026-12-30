import type { Label } from "@/lib/ui-text";

// The words and numbers for the welcome videos. No server code here, so the forms can use them too.
export type WelcomePlace = "landing" | "community";
export const WELCOME_PLACES: Record<WelcomePlace, Label> = {
  landing: { py: "Shǒuyè (hái méi dēnglù de rén)", en: "First page, for visitors" },
  community: { py: "Shèqū, zài tiězi zhōngjiān", en: "Community, between the posts" },
};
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
