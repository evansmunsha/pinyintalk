import "server-only";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import type { CardName } from "@/lib/seen-card-names";

// Which of these cards the person has not closed yet. Before the database push nothing is known here,
// so all of them are given back, and the phone itself remembers what was closed (lib/useClosed.ts).
export async function openCards(userId: string, cards: CardName[]): Promise<Set<CardName>> {
  const closed = await ifReady(() => prisma.seenCard.findMany({ where: { userId, card: { in: cards } }, select: { card: true } }), []);
  const names = new Set(closed.map((row) => row.card));
  return new Set(cards.filter((card) => !names.has(card)));
}

// True when this card may still be shown to the person.
export async function mayShowCard(userId: string, card: CardName): Promise<boolean> {
  return (await openCards(userId, [card])).has(card);
}

// Remembers on the server that a card is finished, for example after the thing it asks for was done.
export async function finishCard(userId: string, card: CardName): Promise<void> {
  await ifReady(() => prisma.seenCard.createMany({ data: [{ userId, card }], skipDuplicates: true }), null);
}
