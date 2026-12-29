// Finds web links in text that people write. No server code here, so pages and server actions can both use it.
// Who may share links is decided in lib/link-permission.ts.

// Matches https://…, www.…, name.com, and name.xx/something. An email address does not count as a link.
// The first group is the character before the link. (Old iPhones cannot use "look behind" in patterns.)
const LINK = /(^|[^\w@.-])((?:[a-z][a-z0-9+.-]{1,20}:\/\/|www\.)[^\s<>"]+|(?:[a-z0-9-]+\.)+(?:com|net|org|io|co|app|dev|info|biz|xyz|website|tv|cn|uk|ru|zm|za|ly|gg)(?![\w@-]|\.\w)(?:[/:?#][^\s<>"]*)?|(?:[a-z0-9-]+\.)+[a-z]{2,15}\/[^\s<>"]*)/gi;

// True only for normal https web links. This stops links that could run code or hide a password.
export function isSafeLink(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.includes(".") && !url.username && !url.password;
  } catch {
    return false;
  }
}

// True when a text has a web link in it. Invisible and look-alike letters are cleaned first, so they cannot hide a link.
export function containsLink(text: string): boolean {
  const clean = text.normalize("NFKC").replace(/[\u200B-\u200F\u2060\uFEFF\u00AD]/g, "");
  return clean.search(LINK) !== -1;
}

export type TextPart = { text: string; href: string | null };

// Cuts a text into normal words and safe links. Links that are not https stay normal words.
export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let end = 0;
  for (const match of text.matchAll(LINK)) {
    const start = (match.index ?? 0) + match[1].length;
    // A full stop or bracket after a link is not part of it.
    const link = match[2].replace(/[.,!?;:)\]'”’]+$/, "");
    const href = /^[a-z][a-z0-9+.-]*:\/\//i.test(link) ? link : `https://${link}`;
    if (!isSafeLink(href)) continue;
    if (start > end) parts.push({ text: text.slice(end, start), href: null });
    parts.push({ text: link, href });
    end = start + link.length;
  }
  if (end < text.length) parts.push({ text: text.slice(end), href: null });
  return parts;
}
