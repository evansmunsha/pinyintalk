import Link from "next/link";
import { Bi } from "@/components/Bi";
import { GroupCover } from "@/components/GroupCover";
import { GroupOwner } from "@/components/GroupOwner";
import { JoinGroupButton } from "@/components/JoinGroupButton";
import { PinyinText } from "@/components/PinyinText";
import type { GroupCardData } from "@/lib/group-cards";
import { GROUP, PROFILE } from "@/lib/ui-text";

// The one card of a group: a piece of the cover, the name, the teacher and how many people are in it.
// A tap on the name opens the group, and a tap on the teacher opens the teacher's profile. The two links never lie inside each other.
// invite: under a shared quiz. Then the button says "Join this group" or "Open this group".
export function GroupCard({ group, invite = false }: { group: GroupCardData; invite?: boolean }) {
  const page = `/community/groups/${group.id}`;
  return (
    <article className={invite ? "group-card group-card--invite" : "group-card"}>
      <Link href={page} className="group-card-link">
        <GroupCover name={group.name} cover={group.cover} shape="piece" />
        <h3>{group.name}</h3>
      </Link>
      <p className="group-card-about"><PinyinText text={group.description} /></p>
      <div className="group-card-facts">
        <GroupOwner owner={group.owner} size={28} />
        <Bi label={invite ? GROUP.members(group.members) : PROFILE.groupStats(group.members, group.posts)} />
      </div>
      {invite && group.isMember
        ? <div><Link href={page} className="button primary"><Bi label={GROUP.openThis} reportable={false} /></Link></div>
        : <JoinGroupButton groupId={group.id} isMember={group.isMember} isOwner={group.isOwner} joinLabel={invite ? GROUP.joinThis : undefined} />}
    </article>
  );
}
