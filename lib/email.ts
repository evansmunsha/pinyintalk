import "server-only";
import { Resend } from "resend";
import { CONTACT_EMAIL } from "@/lib/contact";
import { EMAILS, emailHtml, emailText, type EmailWords } from "@/lib/email-layout";
import { getSiteUrl } from "@/lib/site";

// Sends the app's emails through Resend.
// Settings: RESEND_API_KEY, EMAIL_FROM (for example "Pinyin Talk <hello@pinyintalk.com>") and NEXT_PUBLIC_SITE_URL.

const NOT_ON = "Emails are not switched on yet. Please try later.";

// True when all settings for emails are there. Pages ask this first, so nobody taps a button that cannot work.
export function emailsReady(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim() && process.env.NEXT_PUBLIC_SITE_URL?.trim() && !getSiteUrl().includes("://localhost"));
}

type SendResult = { ok: true } | { ok: false; error: string };

// Sends one email with a heading, a few lines, and one button. The design and the words are in lib/email-layout.ts.
async function sendLinkEmail(to: string, words: EmailWords, url: string): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!apiKey || !from) {
    console.error("[email] RESEND_API_KEY or EMAIL_FROM is not set. The email was NOT sent.");
    return { ok: false, error: NOT_ON };
  }
  // Without the real address, the link would point to a computer nobody else can open.
  if (!process.env.NEXT_PUBLIC_SITE_URL?.trim() || getSiteUrl().includes("://localhost")) {
    console.error("[email] NEXT_PUBLIC_SITE_URL is not set to the real address. The email was NOT sent.");
    return { ok: false, error: NOT_ON };
  }

  const place = { url, siteUrl: getSiteUrl(), contact: CONTACT_EMAIL };
  try {
    const result = await new Resend(apiKey).emails.send({
      from,
      to,
      subject: words.subject,
      text: emailText(words, place),
      html: emailHtml(words, place),
      // Mail apps show their own "unsubscribe" with this address.
      ...(words.off ? { headers: { "List-Unsubscribe": `<${words.off}>` } } : {}),
    });
    if (result.error) {
      console.error("[email] Resend rejected the email:", result.error.name, result.error.message);
      return { ok: false, error: "The email could not be sent." };
    }
    return { ok: true };
  } catch (error) {
    console.error("[email] Resend call failed:", error);
    return { ok: false, error: "The email could not be sent." };
  }
}

// The link for "forgot password".
export const sendPasswordResetEmail = (to: string, url: string) => sendLinkEmail(to, EMAILS.reset, url);

// The link that proves a new account's email is real.
export const sendEmailCheckLink = (to: string, url: string) => sendLinkEmail(to, EMAILS.verify, url);

// The link sent to a new address when someone changes their email.
export const sendEmailChangeLink = (to: string, url: string) => sendLinkEmail(to, EMAILS.change, url);

// "Somebody followed you", see lib/follow-email.ts.
export const sendFollowEmail = (to: string, words: EmailWords, url: string) => sendLinkEmail(to, words, url);
