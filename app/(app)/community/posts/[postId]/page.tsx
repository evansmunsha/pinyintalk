import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { CommunityPost } from "@/components/CommunityPost";
import { lockedIds } from "@/lib/age-lock";
import { adminUserId } from "@/lib/admin";
import { isSwitchOn } from "@/lib/app-settings";
import { getBlockedIds } from "@/lib/community-access";
import { loadPosts } from "@/lib/community-posts";
import prisma from "@/lib/prisma";
import { isSharedQuiz } from "@/lib/quiz";
import { paidPlansOf } from "@/lib/subscriptions";
import { requireUserId } from "@/lib/session";
import "../../community.css";

// The page of one post: the post, and its replies. Notifications about a post open this page.
export default async function PostPage({ params }: { params: Promise<{ postId: string }> }) {
  const userId = await requireUserId();
  const { postId } = await params;
  const place = await prisma.communityQuestion.findUnique({
    where: { id: postId },
    select: { userId: true, groupId: true, group: { select: { name: true, members: { where: { userId }, select: { id: true } } } } },
  });
  // A post of a locked account (under 18) is not shown to anybody.
  if (!place || (await lockedIds()).includes(place.userId)) {
    return <Notice py="Zhège tiězi yǐjīng méi yǒu le" en="This post is gone. The writer or the admin removed it." href="/community" linkPy="Fǎnhuí shèqū" linkEn="Back to Community" />;
  }
  // Permission check: posts in a group are only for its members, as on the group page.
  // Only a quiz the teacher shows on the public community page is for everybody.
  const isMember = Boolean(place.group?.members.length);
  if (place.groupId && !isMember && !(await isSharedQuiz(postId))) {
    return <Notice py="Zhè shì xiǎozǔ lǐ de tiězi" en={`This post is in the group ${place.group?.name ?? ""}. Join the group to read it.`} href={`/community/groups/${place.groupId}`} linkPy="Kàn xiǎozǔ" linkEn="See the group" />;
  }

  const [viewer, learnersCanReply, adminId, blocked, posts] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
    isSwitchOn("learnersCanReply"),
    adminUserId(),
    getBlockedIds(userId),
    loadPosts(userId, { id: postId }, 1, { outsideGroup: !isMember }),
  ]);
  const post = posts[0];
  const blockedIds = new Set(blocked);
  const plans = await paidPlansOf(post ? [post.userId] : []);

  return (
    <section className="pt-community stack-page" aria-labelledby="post-title">
      <BackLink href={place.groupId && isMember ? `/community/groups/${place.groupId}` : "/community"} />
      <PageHeader id="post-title" title={{ py: "Tiězi", en: "Post" }} help={{ py: "Yí gè tiězi hé suǒyǒu huífù", en: "One post, with all replies." }} />
      {post && <CommunityPost question={post} currentUserId={userId} currentUserRole={viewer?.role} learnersCanReply={learnersCanReply} adminId={adminId} blockedIds={blockedIds} plan={post && plans.get(post.userId)} />}
    </section>
  );
}

// A friendly page when the post cannot be shown.
function Notice({ py, en, href, linkPy, linkEn }: { py: string; en: string; href: string; linkPy: string; linkEn: string }) {
  return (
    <section className="stack-page">
      <BackLink href="/community" />
      <div className="card form-stack">
        <Bi label={{ py, en }} />
        <Link href={href} className="button primary"><Bi label={{ py: linkPy, en: linkEn }} reportable={false} /></Link>
      </div>
    </section>
  );
}
