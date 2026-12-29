import "server-only";
import { Resend } from "resend";
import { getSiteUrl } from "@/lib/site";

// Sends the app's emails through Resend.
// Settings: RESEND_API_KEY, EMAIL_FROM (for example "Pinyin Talk <hello@pinyintalk.com>") and NEXT_PUBLIC_SITE_URL.

const NOT_ON = "Emails are not switched on yet. Please try later.";

// True when all settings for emails are there. Pages ask this first, so nobody taps a button that cannot work.
export function emailsReady(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim() && process.env.NEXT_PUBLIC_SITE_URL?.trim() && !getSiteUrl().includes("://localhost"));
}

type SendResult = { ok: true } | { ok: false; error: string };

// Sends one email with a heading, a few lines, and one button.
async function sendLinkEmail(to: string, mail: { subject: string; lines: string[]; button: string; url: string; footer: string }): Promise<SendResult> {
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

  try {
    const result = await new Resend(apiKey).emails.send({
      from,
      to,
      subject: mail.subject,
      text: `${mail.lines.join("\n\n")}\n\n${mail.url}\n\n${mail.footer}`,
      html: `
        <div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;line-height:1.6;color:#111827;">
          <h2 style="margin-bottom:4px;">${mail.subject}</h2>
          ${mail.lines.map((line) => `<p>${line}</p>`).join("")}
          <p style="margin:28px 0;">
            <a href="${mail.url}" style="display:inline-block;padding:12px 20px;background:#0f766e;color:#ffffff;text-decoration:none;border-radius:8px;">${mail.button}</a>
          </p>
          <p style="color:#6b7280;">${mail.footer}</p>
        </div>`,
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
export function sendPasswordResetEmail(to: string, url: string) {
  return sendLinkEmail(to, {
    subject: "Reset your Pinyin Talk password",
    lines: ["Someone asked to reset the password for this account. If that was you, tap the button to choose a new password.", "The link works for 60 minutes and can be used only once."],
    button: "Choose a new password",
    url,
    footer: "If you did not ask for this, you can ignore this email. Your password stays the same.",
  });
}

// The link that proves a new account's email is real.
export function sendEmailCheckLink(to: string, url: string) {
  return sendLinkEmail(to, {
    subject: "Confirm your email for Pinyin Talk",
    lines: ["Welcome to Pinyin Talk. Tap the button to confirm that this is your email.", "The link works for 24 hours."],
    button: "Confirm my email",
    url,
    footer: "If you did not make an account, you can ignore this email.",
  });
}

// The link sent to a new address when someone changes their email.
export function sendEmailChangeLink(to: string, url: string) {
  return sendLinkEmail(to, {
    subject: "Confirm your new email for Pinyin Talk",
    lines: ["Tap the button to use this email for your Pinyin Talk account. Until then, your old email stays.", "The link works for 24 hours."],
    button: "Use this email",
    url,
    footer: "If you did not ask for this, you can ignore this email.",
  });
}
