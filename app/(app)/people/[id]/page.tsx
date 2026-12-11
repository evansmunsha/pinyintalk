// PATH: app/(app)/people/[id]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { FollowButton } from "@/components/FollowButton";
import { PrivateChatInviteButton } from "@/components/PrivateChatInviteButton";
import { Pinyin } from "@/components/Pinyin";
import { PinyinText } from "@/components/PinyinText";
import { ProfileDotsMenu } from "@/components/ProfileDotsMenu";
import { PublicProfileTabs } from "@/components/PublicProfileTabs";
import { UserAvatar } from "@/components/UserAvatar";
import { UserProfileLink } from "@/components/UserProfileLink";
import styles from "./profile.module.css";
import prisma from "@/lib/prisma";
import { getPrivateChatStatuses } from "@/lib/community-access";
import { requireUserId } from "@/lib/session";
import { PROFILE, PROFILE_LEVELS } from "@/lib/ui-text";

const PINYIN_DIGITS = ["líng", "yī", "èr", "sān", "sì", "wǔ", "liù", "qī", "bā", "jiǔ"];
const PINYIN_MONTHS = ["yī", "èr", "sān", "sì", "wǔ", "liù", "qī", "bā", "jiǔ", "shí", "shí yī", "shí èr"];

function dayInPinyin(day: number) {
  if (day <= 10) return PINYIN_DIGITS[day];
  if (day < 20) return `shí ${PINYIN_DIGITS[day - 10]}`;
  if (day === 20) return "èr shí";
  if (day < 30) return `èr shí ${PINYIN_DIGITS[day - 20]}`;
  if (day === 30) return "sān shí";
  return "sān shí yī";
}

function formatProfileDate(date: Date) {
  const year = String(date.getFullYear()).split("").map((digit) => PINYIN_DIGITS[Number(digit)]).join(" ");
  const month = date.getMonth() + 1;
  return {
    py: `${year} nián ${PINYIN_MONTHS[month - 1]} yuè ${dayInPinyin(date.getDate())} rì`,
    en: date.toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" }),
  };
}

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
      pinyinName: true,
      bio: true,
      spokenLanguages: true,
      taughtLanguages: true,
      lessonLinks: true,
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
        questionId: true,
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
    dateLabel: formatProfileDate(post.createdAt),
    audioSrc: post.voiceNoteUrl ? `/api/community/audio/question/${post.id}` : null,
    contentType: "question" as const,
    contentId: post.id,
    questionId: post.id,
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
    meaning: response.examplePinyin ? response.text : null,
    level: null,
    createdAt: response.createdAt.toISOString(),
    dateLabel: formatProfileDate(response.createdAt),
    audioSrc: `/api/community/audio/response/${response.id}`,
    contentType: "response" as const,
    contentId: response.id,
    questionId: response.questionId,
    replyCount: null,
    feedbackCount: null,
  });
  const voiceItems = [
    ...voicePosts.map(formatVoicePost),
    ...voiceResponses.map(formatVoiceResponse),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30);
  const level = PROFILE_LEVELS[profile.proficiencyLevel];
  const lessonLinks = profile.lessonLinks
    .map(normalizeProfileLink)
    .filter((link) => link.value.length > 0);

  return (
    <div className={styles.profilePage}>
      <div className={styles.pageHeader}>
        <Link href="/community" className={styles.backLink}>
          ← <Bi label={PROFILE.backToCommunity} className="ml-2" />
        </Link>
        {viewerId !== profile.id && (
          <ProfileDotsMenu userId={profile.id} userName={profile.name} />
        )}
      </div>
      <div className={styles.profileLayout}>
        <aside className={styles.profileLeft}>
          <section className={`${styles.card} ${styles.identityCard}`}>
            <UserAvatar name={profile.name} imageUrl={profile.profileImageUrl} size={94} />
            <h1 className={styles.profileName}>{profile.name}</h1>
            {profile.pinyinName?.trim() && (
              <span className={styles.profilePinyin}>
                <Pinyin text={profile.pinyinName} reportable={false} />
              </span>
            )}
            <div className={styles.badges}>
              <CommunityRoleBadge role={profile.role} nativeSpeaker={profile.nativeSpeaker} />
            </div>
            {level && (
              <div className={styles.profileMeta}>
                <div className={styles.metaItem}>
                  <Bi label={level} />
                </div>
              </div>
            )}
            {profile.bio?.trim() && (
              <p className={styles.profileBio}>
                <PinyinText text={profile.bio} />
              </p>
            )}
            <div className={styles.stats} aria-label={`${PROFILE.profile.py} — ${PROFILE.profile.en}`}>
              <div className={styles.stat}>
                <Link href="#profile-tab-posts" className={styles.statLink}>
                  <span className={styles.statValue}>{publicPostCount}</span>
                  <Bi label={PROFILE.posts} />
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
                  reportable
                  initialStatus={chatStatuses[profile.id] ?? null}
                />
                <FollowButton userId={profile.id} initial={Boolean(viewerFollow)} />
              </div>
            )}
            {viewerId === profile.id && (
              <div className={styles.profileActions}>
                <div>
                  <Link href="/me" className={styles.ownerEditLink}>
                    <Bi label={{ py: "Biānjí zīliào", en: "Edit profile" }} />
                  </Link>
                </div>
              </div>
            )}
          </section>

          <section className={`${styles.card} ${styles.aboutCard}`}>
            <h2 className={styles.sectionTitle}><Bi label={PROFILE.about} align="start" /></h2>
            <div className={styles.aboutRow}>
              <Bi label={{ py: "Xuéxí Zhōngwén", en: "Learning Mandarin" }} align="start" />
            </div>
            <div className={styles.aboutRow}>
              <Bi label={PROFILE.memberSince} align="start" />
              <time dateTime={profile.createdAt.toISOString()} className="text-right">
                <Bi label={formatProfileDate(profile.createdAt)} align="end" />
              </time>
            </div>
            {profile.nativeSpeaker && (
              <div className={styles.aboutRow}>
                <Bi label={{ py: "Mǔyǔ zhě", en: "Native Mandarin speaker" }} align="start" />
                <Bi label={{ py: "Shì", en: "Yes" }} align="end" />
              </div>
            )}
            {profile.spokenLanguages.length > 0 && (
              <div className={styles.aboutRow}>
                <Bi label={{ py: "Shuō de yǔyán", en: "Languages spoken" }} align="start" />
                <span><PinyinText text={profile.spokenLanguages.join(", ")} /></span>
              </div>
            )}
            {profile.taughtLanguages.length > 0 && (
              <div className={styles.aboutRow}>
                <Bi label={{ py: "Jiāo de yǔyán", en: "Languages taught" }} align="start" />
                <span><PinyinText text={profile.taughtLanguages.join(", ")} /></span>
              </div>
            )}
            {profile._count.phrases > 0 && (
              <div className={styles.aboutRow}>
                <Bi label={PROFILE.learnedPhrases} align="start" />
                <span>{profile._count.phrases}</span>
              </div>
            )}
            {lessonLinks.length > 0 && (
              <div className={styles.lessonLinks}>
                <Bi label={{ py: "Kèchéng liànjiē", en: "Lesson links" }} align="start" />
                {lessonLinks.map((link, index) => (
                  link.href ? (
                    <a
                      key={`${link.value}-${index}`}
                      href={link.href}
                      target={link.external ? "_blank" : undefined}
                      rel={link.external ? "noopener noreferrer" : undefined}
                    >
                      <PinyinText text={link.value} />
                    </a>
                  ) : (
                    <span key={`${link.value}-${index}`} className={styles.invalidLessonLink} title="This saved lesson link is not a valid web address.">
                      <PinyinText text={link.value} />
                    </span>
                  )
                ))}
              </div>
            )}
          </section>
        </aside>

        <div className={styles.profileRight}>
          {profile.role === "teacher" && (
            <section className={`${styles.card} ${styles.teacherSummary}`}>
              <div className={styles.teacherMetric}>
                <span className={styles.statValue}>{publicTeacherReplyCount}</span>
                <Bi label={PROFILE.teacherReplies} />
              </div>
              <div className={styles.teacherMetric}>
                <span className={styles.statValue}>{profile.ownedGroups.length}</span>
                <Bi label={PROFILE.groupsRun} />
              </div>
            </section>
          )}
          <PublicProfileTabs posts={posts.map(formatPost)} voicePosts={voiceItems} groups={groups} owner={viewerId === profile.id} />
        </div>
      </div>
    </div>
  );
}

function normalizeProfileLink(value: string) {
  const trimmed = value.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { value: trimmed, href: trimmed, external: false };
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return { value: trimmed, href: url.toString(), external: true };
    }
  } catch {
    // Keep an invalid saved value visible as text instead of making it clickable.
  }
  return { value: trimmed, href: null, external: false };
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
        <Bi label={label} />
      </div>
    );
  }

  return (
    <details className={`${styles.stat} ${styles.statDetails}`}>
      <summary>
        <span className={styles.statValue}>{count}</span>
        <Bi label={label} />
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
        {count > people.length && <Bi label={PROFILE.recentConnections(people.length)} align="start" />}
      </div>
    </details>
  );
}