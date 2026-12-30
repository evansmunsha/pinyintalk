import { Prisma } from "@/generated/prisma/client";

// Some tables were added after launch. Until Evans runs "pnpm prisma db push", the database does not
// know them. These helpers keep every old page working in that time.

// True when the error only means "this table, field or choice is not in the database yet".
export function isMissingTable(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError && (error.code === "P2021" || error.code === "P2022")) return true;
  // The same two problems in a step written in plain SQL (lib/adult.ts, lib/word-meanings.ts).
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2010" && /\b(42P01|42703)\b/.test(error.message)) return true;
  return error instanceof Error && /invalid input value for enum/i.test(error.message);
}

// Runs a query on a new table. Gives the fallback when the table does not exist yet.
export async function ifReady<T, F>(query: () => Promise<T>, fallback: F): Promise<T | F> {
  try {
    return await query();
  } catch (error) {
    if (isMissingTable(error)) return fallback;
    throw error;
  }
}

export const NOT_READY = "This part is not switched on yet. Please try again later.";
