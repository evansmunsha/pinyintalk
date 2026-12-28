import "server-only";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import type { NotificationType } from "@/generated/prisma/client";

// Puts one message in a person's notification list (the bell on the Me page).
// A failed notification never stops the thing that caused it, so errors are only logged.
export async function notify(input: { userId: string; type: NotificationType; message: string; link: string; teacherApplicationId?: string }): Promise<void> {
  try {
    await prisma.notification.create({ data: input, select: { id: true } });
  } catch (error) {
    console.error("[notify] could not save notification:", error instanceof Error ? error.name : "unknown");
  }
}

// How many notifications are still unread.
export async function unreadCount(userId: string): Promise<number> {
  return ifReady(() => prisma.notification.count({ where: { userId, readAt: null } }), 0);
}
