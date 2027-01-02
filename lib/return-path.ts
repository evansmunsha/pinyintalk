// The page a person wanted to open before they had to sign in, for example a shared group. Only pages of the community and
// profiles, and only plain addresses of this site. Everything else gives null, so a link can never send somebody to another site.
export function returnPath(value: unknown): string | null {
  return typeof value === "string" && value.length <= 200 && /^\/(?:community|people)(?:\/[A-Za-z0-9_-]+)*$/.test(value) ? value : null;
}
