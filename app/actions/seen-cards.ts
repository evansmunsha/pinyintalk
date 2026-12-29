"use server";

import { isMissingTable } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { CARD_NAMES, type CardName } from "@/lib/seen-card-names";
import { requireUserId } from "@/lib/session";

// Remembers that a person closed a card, on all their devices.
export async function closeCardAction(card: CardName): Promise<void> {
  const userId = await requireUserId();
  if (!CARD_NAMES.includes(card)) return;
  try {
    await prisma.seenCard.createMany({ data: [{ userId, card }], skipDuplicates: true });
  } catch (error) {
    if (!isMissingTable(error)) console.error("[cards] could not save:", error);
  }
}
