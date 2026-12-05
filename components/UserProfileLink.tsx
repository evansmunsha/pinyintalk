import Link from "next/link";
import { UserAvatar } from "@/components/UserAvatar";

export function UserProfileLink({
  userId,
  name,
  imageUrl,
  size = 36,
  className = "",
  nameClassName = "",
}: {
  userId: string;
  name: string;
  imageUrl: string | null;
  size?: number;
  className?: string;
  nameClassName?: string;
}) {
  return (
    <Link
      href={`/people/${encodeURIComponent(userId)}`}
      aria-label={name}
      className={`flex min-w-0 items-center gap-2 rounded-lg focus-visible:outline-offset-2 ${className}`}
    >
      <UserAvatar name={name} imageUrl={imageUrl} size={size} />
      <span className={`min-w-0 break-words font-medium ${nameClassName}`}>{name}</span>
    </Link>
  );
}
