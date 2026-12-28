import "server-only";
import { unstable_cache } from "next/cache";
import type { LabelOverrides } from "@/lib/label-key";
import prisma from "@/lib/prisma";

export const LABELS_TAG = "labels";

// Reads the corrected labels once and remembers them until the admin changes one.
const readOverrides = unstable_cache(
  async (): Promise<LabelOverrides> => {
    const rows = await prisma.labelOverride.findMany({ select: { key: true, py: true, en: true } });
    return Object.fromEntries(rows.map(({ key, py, en }) => [key, { py, en }]));
  },
  ["label-overrides"],
  { tags: [LABELS_TAG] },
);

// If the database cannot answer, the app simply shows the words from the code.
export async function getLabelOverrides(): Promise<LabelOverrides> {
  try {
    return await readOverrides();
  } catch {
    return {};
  }
}
