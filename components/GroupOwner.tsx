import Link from "next/link";
import { Bi } from "@/components/Bi";
import { UserAvatar } from "@/components/UserAvatar";
import { GROUP } from "@/lib/ui-text";

// Who made the group: the round picture and "By Evans". Both together are one link to the public profile.
// Give it a person whose picture went through hidePicture (lib/privacy.ts).
export function GroupOwner({ owner, size = 40 }: { owner: { id: string; name: string; profileImageUrl: string | null }; size?: number }) {
  return (
    <Link href={`/people/${encodeURIComponent(owner.id)}`} className="group-owner" aria-label={`By ${owner.name}. Open the profile`}>
      <UserAvatar name={owner.name} imageUrl={owner.profileImageUrl} size={size} />
      <Bi label={GROUP.by(owner.name)} reportable={false} />
    </Link>
  );
}
