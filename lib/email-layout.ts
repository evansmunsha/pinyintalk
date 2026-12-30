import type { Label } from "@/lib/ui-text";

// The one design of every email: the logo, a heading, a few short lines, one big button and a quiet footer.
// Pinyin is on top, small and grey, and English is below. Mail apps know only simple tables with styles inside, so that is what it uses:
// no web fonts, no scripts, no tracking. The colours are full colours on a full background, so they stay readable when a mail app
// turns an email dark by itself.

export type EmailWords = { subject: string; heading: Label; lines: Label[]; button: Label };
export type EmailPlace = { url: string; siteUrl: string; contact: string };

export const EMAIL_IGNORE: Label = { py: "Rúguǒ zhè bú shì nǐ yào de, bú yòng guǎn zhè fēng yóujiàn", en: "If you did not ask for this, you can ignore this email." };
const PLAIN_LINK: Label = { py: "Ànniǔ bù xíng ma? Dǎkāi zhège liànjiē", en: "Does the button not work? Open this link:" };

const FONT = "font-family:Arial,Helvetica,sans-serif;";
const DARK = "#1f2933";
const GREY = "#5f6b76";
const TEAL = "#0f766e";

const safe = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Pinyin on top, English below.
const pair = (label: Label, size: number, bold = false, color = DARK) =>
  `<span style="display:block;${FONT}font-size:14px;line-height:20px;color:${GREY};">${safe(label.py)}</span><span style="display:block;${FONT}font-size:${size}px;line-height:${Math.round(size * 1.5)}px;color:${color};${bold ? "font-weight:bold;" : ""}">${safe(label.en)}</span>`;

const row = (inside: string, space = "0 0 16px") => `<tr><td align="left" bgcolor="#ffffff" style="background-color:#ffffff;padding:${space};">${inside}</td></tr>`;

export function emailHtml(words: EmailWords, { url, siteUrl, contact }: EmailPlace): string {
  const link = safe(url);
  const site = siteUrl.replace(/^https?:\/\//, "");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${safe(words.subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#eef1f3;" bgcolor="#eef1f3">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#eef1f3" style="background-color:#eef1f3;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="max-width:560px;background-color:#ffffff;border:1px solid #d5dbe0;border-radius:8px;">
<tr><td style="padding:24px 20px 8px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
${row(`<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="48" valign="middle" style="padding:0 12px 0 0;"><img src="${safe(siteUrl)}/icons/icon-192.png" width="48" height="48" alt="" style="display:block;width:48px;height:48px;border:0;border-radius:8px;"></td><td valign="middle" style="${FONT}font-size:20px;line-height:28px;font-weight:bold;color:${DARK};">Pinyin Talk</td></tr></table>`, "0 0 20px")}
${row(`<h1 style="margin:0;font-size:22px;font-weight:normal;">${pair(words.heading, 22, true)}</h1>`)}
${words.lines.map((line) => row(pair(line, 16))).join("\n")}
<tr><td align="left" style="padding:8px 0 20px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="${TEAL}" style="background-color:${TEAL};border-radius:8px;">
<a href="${link}" target="_blank" style="display:inline-block;padding:12px 24px;border:1px solid ${TEAL};border-radius:8px;background-color:${TEAL};${FONT}text-decoration:none;color:#ffffff;"><span style="display:block;font-size:14px;line-height:20px;color:#ffffff;">${safe(words.button.py)}</span><span style="display:block;font-size:16px;line-height:24px;font-weight:bold;color:#ffffff;">${safe(words.button.en)}</span></a>
</td></tr></table>
</td></tr>
${row(`${pair(PLAIN_LINK, 14, false, GREY)}<a href="${link}" target="_blank" style="${FONT}font-size:14px;line-height:20px;color:${TEAL};text-decoration:underline;word-break:break-all;overflow-wrap:anywhere;">${link}</a>`)}
</table>
</td></tr>
<tr><td style="padding:16px 20px 20px;border-top:1px solid #d5dbe0;">
${pair(EMAIL_IGNORE, 14, false, GREY)}
<p style="margin:12px 0 0;${FONT}font-size:14px;line-height:20px;color:${GREY};"><a href="${safe(siteUrl)}" target="_blank" style="color:${TEAL};text-decoration:underline;">${safe(site)}</a> &nbsp;·&nbsp; <a href="mailto:${safe(contact)}" style="color:${TEAL};text-decoration:underline;">${safe(contact)}</a></p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

// The same words without a design, for mail apps that show only text.
export function emailText(words: EmailWords, { url, siteUrl, contact }: EmailPlace): string {
  const both = (label: Label) => `${label.py}\n${label.en}`;
  return ["Pinyin Talk", both(words.heading), ...words.lines.map(both), `${both(words.button)}:\n${url}`, both(EMAIL_IGNORE), `${siteUrl}\n${contact}`].join("\n\n");
}

// The words of the three emails of the app.
export const EMAILS = {
  reset: {
    subject: "Reset your Pinyin Talk password",
    heading: { py: "Xuǎn yí gè xīn mìmǎ", en: "Choose a new password" },
    lines: [
      { py: "Yǒu rén xiǎng huàn zhège zhànghào de mìmǎ", en: "Someone asked to reset the password for this account. If that was you, tap the button." },
      { py: "Liànjiē liùshí fēnzhōng yǒuxiào, zhǐ néng yòng yí cì", en: "The link works for 60 minutes and can be used only once. If it was not you, your password stays the same." },
    ],
    button: { py: "Xuǎn xīn mìmǎ", en: "Choose a new password" },
  },
  verify: {
    subject: "Confirm your email for Pinyin Talk",
    heading: { py: "Huānyíng! Qǐng quèrèn nǐ de yóuxiāng", en: "Welcome! Please confirm your email" },
    lines: [
      { py: "Diǎn ànniǔ, gàosu wǒmen zhè shì nǐ de yóuxiāng", en: "Tap the button to confirm that this is your email." },
      { py: "Liànjiē èrshísì xiǎoshí yǒuxiào", en: "The link works for 24 hours." },
    ],
    button: { py: "Quèrèn wǒ de yóuxiāng", en: "Confirm my email" },
  },
  change: {
    subject: "Confirm your new email for Pinyin Talk",
    heading: { py: "Quèrèn nǐ de xīn yóuxiāng", en: "Confirm your new email" },
    lines: [
      { py: "Diǎn ànniǔ, yòng zhège yóuxiāng. Zài nà yǐqián, jiù de yóuxiāng bú biàn", en: "Tap the button to use this email for your account. Until then, your old email stays." },
      { py: "Liànjiē èrshísì xiǎoshí yǒuxiào", en: "The link works for 24 hours." },
    ],
    button: { py: "Yòng zhège yóuxiāng", en: "Use this email" },
  },
} as const satisfies Record<string, EmailWords>;
export type EmailKind = keyof typeof EMAILS;
