"use client";

import { useEffect } from "react";
import { markNotificationsReadAction } from "@/app/actions/notifications";

// Marks the list as read once it is really on the screen.
export function MarkNotificationsRead() {
  useEffect(() => {
    markNotificationsReadAction().catch(() => undefined);
  }, []);
  return null;
}
