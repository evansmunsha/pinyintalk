import "server-only";
import { Resend } from "resend";
import { getSiteUrl } from "@/lib/site";

/**
 * Sends transactional email through Resend.
 *
 * Settings used:
 * - RESEND_API_KEY  — the API key from resend.com
 * - EMAIL_FROM       — the "From" address, for example "Pinyin Talk <hello@yourdomain.com>"
 *
 * The reset link is built from NEXT_PUBLIC_SITE_URL (via getSiteUrl).
 * If that setting is missing, getSiteUrl() falls back to localhost. We refuse
 * to send a localhost link: the caller gets a clear error and the email is
 * skipped, instead of the learner receiving a useless link.
 */
export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!apiKey || !from) {
    console.error("[email] RESEND_API_KEY or EMAIL_FROM is not set. Password reset email was NOT sent.");
    return { ok: false, error: "Email settings are missing." };
  }

  const siteUrl = getSiteUrl();
  if (siteUrl.startsWith("http://localhost")) {
    console.error("[email] NEXT_PUBLIC_SITE_URL is not set, so the reset link would point at localhost. Email was NOT sent.");
    return { ok: false, error: "The site address setting is missing." };
  }

  const resend = new Resend(apiKey);
  try {
    const result = await resend.emails.send({
      from,
      to,
      subject: "Reset your Pinyin Talk password",
      html: `
        <div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;line-height:1.6;color:#111827;">
          <h2 style="margin-bottom:4px;">Reset your Pinyin Talk password</h2>
          <p style="margin-top:0;">Pinyin Talk · pīnyīn</p>
          <p>Someone asked to reset the password for this account. If that was you, tap the button below to choose a new password.</p>
          <p style="margin:28px 0;">
            <a href="${resetUrl}"
               style="display:inline-block;padding:12px 20px;background:#0f766e;color:#ffffff;text-decoration:none;border-radius:8px;">
              Choose a new password
            </a>
          </p>
          <p>The link works for <strong>60 minutes</strong> and can be used only once.</p>
          <p style="color:#6b7280;">If you did not ask for this, you can ignore this email. Your password stays the same.</p>
        </div>
      `,
    });
    if (result.error) {
      console.error("[email] Resend rejected the reset email:", result.error);
      return { ok: false, error: "The email could not be sent." };
    }
    return { ok: true };
  } catch (error) {
    console.error("[email] Resend call failed:", error);
    return { ok: false, error: "The email could not be sent." };
  }
}
