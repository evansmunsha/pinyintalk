import { APP_TIME_ZONE } from "@/lib/config";

// The clock of the app: a day starts at midnight in Zambia (APP_TIME_ZONE in lib/config.ts), not in world time (UTC).

// The day as "2026-12-30".
export function dayKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en", { timeZone: APP_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

// The moment a day like "2026-12-30" starts in Zambia. Null when it is not a real day.
export function startOfDay(day: string): Date | null {
  const midnight = /^\d{4}-\d{2}-\d{2}$/.test(day) ? new Date(`${day}T00:00:00Z`) : null;
  if (!midnight || Number.isNaN(midnight.getTime()) || midnight.toISOString().slice(0, 10) !== day) return null;
  // How far the clock in Zambia is from world time.
  const parts = new Intl.DateTimeFormat("en", { timeZone: APP_TIME_ZONE, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(midnight);
  const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);
  const ahead = Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute")) - midnight.getTime();
  return new Date(midnight.getTime() - ahead);
}

export const startOfToday = (): Date => startOfDay(dayKey())!;

// "Dec 30, 2026, 14:05" for the Admin room, in Zambia time.
export function zambiaTime(date: Date): string {
  const time = date.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: APP_TIME_ZONE });
  return `${date.toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric", timeZone: APP_TIME_ZONE })}, ${time}`;
}
