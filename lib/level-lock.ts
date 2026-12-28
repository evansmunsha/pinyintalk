// A learner can change their level once every 60 days.
const LOCK_DAYS = 60;

// The day the level can change again, or null if it can change now.
export function levelLockedUntil(setAt: Date | null): Date | null {
  if (!setAt) return null;
  const until = new Date(setAt.getTime() + LOCK_DAYS * 24 * 60 * 60 * 1000);
  return until > new Date() ? until : null;
}
