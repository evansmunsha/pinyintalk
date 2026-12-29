import Link from "next/link";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { CommunityPost } from "@/components/CommunityPost";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { UserProfileLink } from "@/components/UserProfileLink";
import { adminUserId } from "@/lib/admin";
import { isSwitchOn } from "@/lib/app-settings";
import { getBlockedIds } from "@/lib/community-access";
import { loadLikers, loadPosts } from "@/lib/community-posts";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import "../../community.css";

// The page of one post: the post, its replies, and who likes it. Notifications about a post open this page.
export default async function PostPage({ params }: { params: Promise<{ postId: string }> }) {
  const userId = await requireUserId();
  const { postId } = await params;
  const place = await prisma.communityQuestion.findUnique({
    where: { id: postId },
    select: { groupId: true, group: { select: { name: true, members: { where: { userId }, select: { id: true } } } } },
  });
  if (!place) {
    return <Notice py="Zhège tiězi yǐjīng méi yǒu le" en="This post is gone. The writer or the admin removed it." href="/community" linkPy="Fǎnhuí shèqū" linkEn="Back to Community" />;
  }
  // Permission check: posts in a group are only for its members, as on the group page.
  if (place.groupId && !place.group?.members.length) {
    return <Notice py="Zhè shì xiǎozǔ lǐ de tiězi" en={`This post is in the group ${place.group?.name ?? ""}. Join the group to read it.`} href={`/community/groups/${place.groupId}`} linkPy="Kàn xiǎozǔ" linkEn="See the group" />;
  }

  const [viewer, learnersCanReply, adminId, blocked, posts] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
    isSwitchOn("learnersCanReply"),
    adminUserId(),
    getBlockedIds(userId),
    loadPosts(userId, { id: postId }, 1),
  ]);
  const post = posts[0];
  const blockedIds = new Set(blocked);
  const likers = post?.likes?.count ? await loadLikers(userId, postId, blockedIds) : [];

  return (
    <section className="pt-community stack-page" aria-labelledby="post-title">
      <BackLink href={place.groupId ? `/community/groups/${place.groupId}` : "/community"} />
      <PageHeader id="post-title" title={{ py: "Tiězi", en: "Post" }} help={{ py: "Yí gè tiězi hé suǒyǒu huífù", en: "One post, with all replies and likes." }} />
      {post && <CommunityPost question={post} currentUserId={userId} currentUserRole={viewer?.role} learnersCanReply={learnersCanReply} adminId={adminId} blockedIds={blockedIds} />}

      {post?.likes && (
        <section className="card form-stack" id="likes">
          <h2><Bi label={{ py: "Shéi xǐhuan zhège tiězi", en: `Who likes this post (${post.likes.count})` }} reportable={false} /></h2>
          {likers.length === 0 && <Bi label={{ py: "Hái méiyǒu rén", en: "Nobody yet" }} reportable={false} />}
          <ul className="form-stack">
            {likers.map((person) => (
              <li key={person.id} className="post-card-author">
                {/* A hidden person stays as a name and a badge, without a picture and a link. */}
                {person.hidden ? <span className="font-medium">{person.name}</span> : <UserProfileLink userId={person.id} name={person.name} imageUrl={person.profileImageUrl} />}
                <CommunityRoleBadge role={person.role} nativeSpeaker={person.nativeSpeaker} single reportable={false} />
              </li>
            ))}
          </ul>
          {post.likes.count > likers.length && <Help label={{ py: `Zhèlǐ shì zuì xīn de ${likers.length} gè rén`, en: `The newest ${likers.length} people are shown.` }} />}
        </section>
      )}
    </section>
  );
}

// A friendly page when the post cannot be shown.
function Notice({ py, en, href, linkPy, linkEn }: { py: string; en: string; href: string; linkPy: string; linkEn: string }) {
  return (
    <section className="stack-page">
      <BackLink href="/community" />
      <div className="card form-stack">
        <Bi label={{ py, en }} reportable={false} />
        <Link href={href} className="button primary"><Bi label={{ py: linkPy, en: linkEn }} reportable={false} /></Link>
      </div>
    </section>
  );
}
