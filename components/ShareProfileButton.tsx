import { ShareButton } from "@/components/ShareButton";

// Shares the link of a profile.
export function ShareProfileButton({ userId, name }: { userId: string; name: string }) {
  return <ShareButton path={`/people/${encodeURIComponent(userId)}`} title={`${name} on Pinyin Talk`} />;
}
