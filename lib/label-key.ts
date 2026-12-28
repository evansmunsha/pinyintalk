// The stable key of a label. It is made from the words in the code, so it stays the same
// after the admin corrects what people see. Example: "save-1x9k2f".
export function labelKey(py: string, en: string): string {
  let hash = 0x811c9dc5;
  for (const char of `${py}\n${en}`) hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193) >>> 0;
  const words = en.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return `${words || "label"}-${hash.toString(36)}`;
}

export type LabelOverrides = Record<string, { py: string; en: string }>;
