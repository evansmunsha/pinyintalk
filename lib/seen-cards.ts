import "server-only";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import type { CardName } from "@/lib/seen-card-names";

// True when this card may still be shown to the person. Before the database push it is never shown,
// because the app could not remember that it was closed.
export async function mayShowCard(userId: string, card: CardName): Promise<boolean> {
  return ifReady(async () => !(await prisma.seenCard.findUnique({ where: { userId_card: { userId, card } }, select: { card: true } })), false);
}
