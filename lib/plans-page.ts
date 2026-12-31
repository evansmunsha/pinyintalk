import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isMistakeReportAdmin } from "@/lib/admin";
import { paymentMode } from "@/lib/payments";
import { requireUserId } from "@/lib/session";
import { plansOn } from "@/lib/subscriptions";

// Every page about plans starts with this. While plans are off, people get the normal "not found" page.
// The admin may open them with a test key, to try a payment before the switch goes on.
export async function requirePlans(): Promise<{ userId: string; testing: boolean }> {
  const userId = await requireUserId();
  if (await plansOn()) return { userId, testing: false };
  if (paymentMode() === "test" && (await isMistakeReportAdmin(userId))) return { userId, testing: true };
  notFound();
}

/** The name of the browser tab. While plans are off it says nothing about them. */
export const plansTitle = async (title: string): Promise<Metadata> => ((await plansOn()) ? { title } : {});
