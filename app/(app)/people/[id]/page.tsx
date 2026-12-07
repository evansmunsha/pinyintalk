// PATH: app/(app)/people/[id]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { FollowButton } from "@/components/FollowButton";
import { PrivateChatInviteButton } from "@/components/PrivateChatInviteButton";
import { PublicProfileTabs } from "@/components/PublicProfileTabs";
import { UserAvatar } from "@/components/UserAvatar";
import { UserProfileLink } from "@/components/UserProfileLink";
import styles from "./profile.module.css";
import prisma from "@/lib/prisma";
import { getPrivateChatStatuses } from "@/lib/community-access";
import { requireUserId } from "@/lib/session";
import { PROFILE, PROFILE_LEVELS } from "@/lib/ui-text";

export default async function PublicProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewerId = await requireUserId();
  const profile = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      profileImageUrl: true,
      createdAt: true,
      proficiencyLevel: true,
      role: true,
      nativeSpeaker: true,
      ownedGroups: {
        select: { id: true, name: true, description: true },
      },
      groupMemberships: {
        select: { group: { select: { id: true, name: true, description: true } } },
      },
      followers: {
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { follower: { select: { id: true, name: true, profileImageUrl: true } } },
      },
      following: {
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { following: { select: { id: true, name: true, profileImageUrl: true } } },
      },
      _count: { select: { followers: true, following: true, phrases: true } },
    },
  });
  if (!profile) notFound();

  const [viewerFollow, chatStatuses] = await Promise.all([
    prisma.follow.findUnique({
      where: { followerId_followingId: { followerId: viewerId, followingId: profile.id } },
      select: { id: true },
    }),
    getPrivateChatStatuses(viewerId, [profile.id]),
  ]);
  const publicPostWhere = { userId: profile.id, groupId: null } as const;
  const [posts, voicePosts, voiceResponses, publicPostCount, publicTeacherReplyCount] = await Promise.all([
    prisma.communityQuestion.findMany({
      where: publicPostWhere,
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        text: true,
        meaning: true,
        level: true,
        createdAt: true,
        voiceNoteUrl: true,
        _count: { select: { responses: true, voiceFeedback: true } },
      },
    }),
    prisma.communityQuestion.findMany({
      where: { ...publicPostWhere, voiceNoteUrl: { not: null } },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        text: true,
        meaning: true,
        level: true,
        createdAt: true,
        voiceNoteUrl: true,
        _count: { select: { responses: true, voiceFeedback: true } },
      },
    }),
    prisma.teacherResponse.findMany({
      where: {
        teacherId: profile.id,
        voiceNoteUrl: { not: null },
        question: { groupId: null },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        text: true,
        examplePinyin: true,
        createdAt: true,
      },
    }),
    prisma.communityQuestion.count({ where: publicPostWhere }),
    profile.role === "teacher"
      ? prisma.teacherResponse.count({ where: { teacherId: profile.id, question: { groupId: null } } })
      : Promise.resolve(0),
  ]);
  const groups = [
    ...profile.ownedGroups.map((group) => ({ ...group, role: "owner" as const })),
    ...profile.groupMemberships.map(({ group }) => ({ ...group, role: "member" as const })),
  ].filter((group, index, all) => all.findIndex((candidate) => candidate.id === group.id) === index);
  const formatPost = (post: (typeof posts)[number]) => ({
    id: post.id,
    authorName: profile.name,
    text: post.text,
    meaning: post.meaning,
    level: post.level,
    createdAt: post.createdAt.toISOString(),
    dateLabel: post.createdAt.toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" }),
    audioSrc: post.voiceNoteUrl ? `/api/community/audio/question/${post.id}` : null,
    reportQuestionId: post.id,
    replyCount: post._count.responses,
    feedbackCount: post._count.voiceFeedback,
  });
  const formatVoicePost = (post: (typeof voicePosts)[number]) => ({
    ...formatPost(post),
    audioSrc: `/api/community/audio/question/${post.id}`,
  });
  const formatVoiceResponse = (response: (typeof voiceResponses)[number]) => ({
    id: response.id,
    authorName: profile.name,
    text: response.examplePinyin ?? response.text,
    meaning: null,
    level: null,
    createdAt: response.createdAt.toISOString(),
    dateLabel: response.createdAt.toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" }),
    audioSrc: `/api/community/audio/response/${response.id}`,
    reportQuestionId: null,
    replyCount: null,
    feedbackCount: null,
  });
  const voiceItems = [
    ...voicePosts.map(formatVoicePost),
    ...voiceResponses.map(formatVoiceResponse),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30);
  const level = PROFILE_LEVELS[profile.proficiencyLevel];

  return (
    <div className={styles.profilePage}>
      <Link href="/community" className={styles.backLink}>
        ← <Bi label={PROFILE.backToCommunity} className="ml-2" reportable={false} />
      </Link>
      <div className={styles.profileLayout}>
        <aside className={styles.profileLeft}>
          <section className={`${styles.card} ${styles.identityCard}`}>
            <UserAvatar name={profile.name} imageUrl={profile.profileImageUrl} size={94} />
            <h1 className={styles.profileName}>{profile.name}</h1>
            <div className={styles.badges}>
              <CommunityRoleBadge role={profile.role} nativeSpeaker={profile.nativeSpeaker} reportable={false} />
            </div>
            {level && (
              <div className={styles.profileMeta}>
                <div className={styles.metaItem}>
                  <Bi label={level} reportable={false} />
                </div>
              </div>
            )}
            <div className={styles.stats} aria-label={`${PROFILE.profile.py} — ${PROFILE.profile.en}`}>
              <div className={styles.stat}>
                <Link href="#profile-tab-posts" className={styles.statLink}>
                  <span className={styles.statValue}>{publicPostCount}</span>
                  <Bi label={PROFILE.posts} reportable={false} />
                </Link>
              </div>
              <ConnectionStat
                label={PROFILE.followers}
                count={profile._count.followers}
                people={profile.followers.map(({ follower }) => follower)}
              />
              <ConnectionStat
                label={PROFILE.following}
                count={profile._count.following}
                people={profile.following.map(({ following }) => following)}
              />
            </div>
            {viewerId !== profile.id && (
              <div className={styles.profileActions}>
                <PrivateChatInviteButton
                  userId={profile.id}
                  label={PROFILE.chatPrivately}
                  initialStatus={chatStatuses[profile.id] ?? null}
                />
                <FollowButton userId={profile.id} initial={Boolean(viewerFollow)} />
              </div>
            )}
          </section>

          <section className={`${styles.card} ${styles.aboutCard}`}>
            <h2 className={styles.sectionTitle}><Bi label={PROFILE.about} align="start" reportable={false} /></h2>
            <div className={styles.aboutRow}>
              <Bi label={{ py: "Xuéxí Zhōngwén", en: "Learning" }} align="start" reportable={false} />
              <span>Mandarin</span>
            </div>
            <div className={styles.aboutRow}>
              <Bi label={PROFILE.memberSince} align="start" reportable={false} />
              <time dateTime={profile.createdAt.toISOString()}>
                {profile.createdAt.toLocaleDateString("en", { year: "numeric", month: "long" })}
              </time>
            </div>
            {profile.nativeSpeaker && (
              <div className={styles.aboutRow}>
                <Bi label={{ py: "Mǔyǔ zhě", en: "Native Mandarin speaker" }} align="start" reportable={false} />
                <span aria-label="Yes">✓</span>
              </div>
            )}
            {profile._count.phrases > 0 && (
              <div className={styles.aboutRow}>
                <Bi label={PROFILE.learnedPhrases} align="start" reportable={false} />
                <span>{profile._count.phrases}</span>
              </div>
            )}
          </section>
        </aside>

        <div className={styles.profileRight}>
          {profile.role === "teacher" && (
            <section className={`${styles.card} ${styles.teacherSummary}`}>
              <div className={styles.teacherMetric}>
                <span className={styles.statValue}>{publicTeacherReplyCount}</span>
                <Bi label={PROFILE.teacherReplies} reportable={false} />
              </div>
              <div className={styles.teacherMetric}>
                <span className={styles.statValue}>{profile.ownedGroups.length}</span>
                <Bi label={PROFILE.groupsRun} reportable={false} />
              </div>
            </section>
          )}
          <PublicProfileTabs posts={posts.map(formatPost)} voicePosts={voiceItems} groups={groups} />
        </div>
      </div>
    </div>
  );
}

function ConnectionStat({
  label,
  count,
  people,
}: {
  label: { py: string; en: string };
  count: number;
  people: Array<{ id: string; name: string; profileImageUrl: string | null }>;
}) {
  if (count === 0) {
    return (
      <div className={styles.stat}>
        <span className={styles.statValue}>{count}</span>
        <Bi label={label} reportable={false} />
      </div>
    );
  }

  return (
    <details className={`${styles.stat} ${styles.statDetails}`}>
      <summary>
        <span className={styles.statValue}>{count}</span>
        <Bi label={label} reportable={false} />
      </summary>
      <div className={styles.connectionList}>
        {people.map((person) => (
          <UserProfileLink
            key={person.id}
            userId={person.id}
            name={person.name}
            imageUrl={person.profileImageUrl}
            size={28}
            className={styles.connectionLink}
          />
        ))}
        {count > people.length && <Bi label={PROFILE.recentConnections(people.length)} align="start" reportable={false} />}
      </div>
    </details>
  );
}