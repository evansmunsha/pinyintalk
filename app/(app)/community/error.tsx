"use client";

import { PageError } from "@/components/PageError";

export default function CommunityError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <PageError reset={reset} />;
}
