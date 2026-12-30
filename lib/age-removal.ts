import "server-only";
import { deleteAccountAndFiles } from "@/lib/account-delete";
import { adminUserId } from "@/lib/admin";
import { logAdmin } from "@/lib/admin-log-write";
import { removalDay } from "@/lib/age-lock";
import { UNDER_AGE_DAYS } from "@/lib/config";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";

// The work of the daily job (app/api/cron/age-locks). Nothing else in the app may call it.

// Removes accounts that are locked for UNDER_AGE_DAYS days or longer, in the same way as "Delete my account".
// An account with an appeal that waits is kept. When a table is missing, nothing is removed.
export async function removeOldLockedAccounts(most = 10): Promise<{ removed: number; failed: number }> {
  const due = () => ifReady(() => prisma.$queryRaw<Array<{ id: string; since: Date }>>`
    SELECT u."id", u."underageAt" AS "since" FROM "User" u
    WHERE u."underageAt" <= (NOW() AT TIME ZONE 'UTC') - make_interval(days => ${UNDER_AGE_DAYS}::int) AND u."role"::text <> 'teacher'
      AND NOT EXISTS (SELECT 1 FROM "AgeAppeal" a WHERE a."userId" = u."id" AND a."answeredAt" IS NULL)
    ORDER BY u."underageAt" ASC LIMIT ${most}`, []);
  const adminId = await adminUserId();
  let removed = 0;
  let failed = 0;
  for (const { id } of await due()) {
    if (id === adminId) continue;
    try {
      // Asked again just before each one, because the admin may have opened the account a moment ago.
      const now = (await due()).find((row) => row.id === id);
      if (!now || Date.now() < removalDay(now.since).getTime()) continue;
      await deleteAccountAndFiles(id);
      await logAdmin("Account removed, under 18", `${id}. Locked on ${now.since.toISOString().slice(0, 10)}.`);
      removed += 1;
    } catch (error) {
      failed += 1;
      console.error("[age locks] an account could not be removed:", error instanceof Error ? error.name : "unknown");
    }
  }
  return { removed, failed };
}
