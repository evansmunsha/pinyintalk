// The email address people can write to. It is shown on the legal pages, the About page and the footers.
// Setting: NEXT_PUBLIC_CONTACT_EMAIL. Without it, the address on the app's own domain is shown.
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "hello@pinyintalk.com";
