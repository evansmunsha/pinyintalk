import "./public-profile.css";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, UserRound } from "lucide-react";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { FollowButton } from "@/components/FollowButton";
import { PrivateChatInviteButton } from "@/components/PrivateChatInviteButton";
import { ProfileBlockButton } from "@/components/ProfileBlockButton";
import { PublicProfileTabsRebuilt } from "@/components/PublicProfileTabsRebuilt";
import { UserAvatar } from "@/components/UserAvatar";
import { UserProfileLink } from "@/components/UserProfileLink";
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

export default async function PublicProfileRebuiltPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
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

  const [viewerFollow, chatStatuses, blocks, posts, voicePosts, voiceResponses, publicPostCount, publicTeacherReplyCount] =
    await Promise.all([
      prisma.follow.findUnique({
        where: { followerId_followingId: { followerId: viewerId, followingId: profile.id } },
        select: { id: true },
      }),
      getPrivateChatStatuses(viewerId, [profile.id]),
      viewerId === profile.id
        ? Promise.resolve([])
        : prisma.userBlock.findMany({
            where: {
              OR: [
                { blockerId: viewerId, blockedId: profile.id },
                { blockerId: profile.id, blockedId: viewerId },
              ],
            },
            select: { blockerId: true, blockedId: true },
          }),
      prisma.communityQuestion.findMany({
        where: { userId: profile.id, groupId: null },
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
        where: { userId: profile.id, groupId: null, voiceNoteUrl: { not: null } },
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
      prisma.communityQuestion.count({ where: { userId: profile.id, groupId: null } }),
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
  const owner = viewerId === profile.id;
  const blockedBetween = blocks.length > 0;
  const viewerBlockedProfile = blocks.some((block) => block.blockerId === viewerId);
  const level = PROFILE_LEVELS[profile.proficiencyLevel];
  const lessonLinks = profile.lessonLinks.map(normalizeProfileLink).filter((link) => link.value.length > 0);

  return (
    <div className="profile-rebuild">
      <Link href="/community" className="profile-rebuild__back">
        <ArrowLeft size={17} aria-hidden="true" />
        <Bi label={PROFILE.backToCommunity} reportable={false} />
      </Link>

      <div className="profile-rebuild__layout">
        <aside className="profile-rebuild__sidebar">
          <section className="profile-rebuild__card profile-rebuild__identity">
            <div className="profile-rebuild__avatar">
              <UserAvatar name={profile.name} imageUrl={profile.profileImageUrl} size={94} />
            </div>
            <h1 className="profile-rebuild__name">
              <Bi label={{ py: profile.pinyinName?.trim() ?? "", en: profile.name }} align="center" reportable={false} />
            </h1>
            <div className="profile-rebuild__badges">
              <CommunityRoleBadge role={profile.role} nativeSpeaker={profile.nativeSpeaker} />
              {level && profile.role !== "teacher" && !profile.nativeSpeaker && (
                <span className="profile-rebuild__level-badge">
                  <Bi label={level} reportable={false} />
                </span>
              )}
            </div>
            <div className="profile-rebuild__stats" aria-label={`${PROFILE.profile.py} — ${PROFILE.profile.en}`}>
              <a href="#profile-rebuilt-tab-posts" className="profile-rebuild__stat">
                <strong>{publicPostCount}</strong>
                <Bi label={PROFILE.posts} />
              </a>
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
            {owner ? (
              <div className="profile-rebuild__actions">
                <Link href="/me" className="profile-rebuild__button profile-rebuild__button--primary">
                  <BookOpen size={16} aria-hidden="true" />
                  <Bi label={{ py: "Gēnggǎi zīliào", en: "Edit profile" }} reportable={false} />
                </Link>
              </div>
            ) : (
              <>
                {!blockedBetween && (
                  <div className="profile-rebuild__actions">
                    <PrivateChatInviteButton
                      userId={profile.id}
                      label={PROFILE.chatPrivately}
                      reportable
                      initialStatus={chatStatuses[profile.id] ?? null}
                    />
                    <FollowButton userId={profile.id} initial={Boolean(viewerFollow)} />
                  </div>
                )}
                {blockedBetween && (
                  <p className="profile-rebuild__blocked-note">
                    <Bi
                      label={{ py: "Liáotiān hé guānzhù wúfǎ shǐyòng", en: "Messaging and following are unavailable." }}
                      reportable={false}
                    />
                  </p>
                )}
              </>
            )}
          </section>

          <section className="profile-rebuild__card profile-rebuild__about">
            <h2><Bi label={PROFILE.about} align="start" /></h2>
            <div className="profile-rebuild__about-row">
              <Bi label={{ py: "Xuéxí zhōng", en: "Learning" }} align="start" />
              <Bi label={{ py: "Zhōngwén", en: "Mandarin" }} align="end" />
            </div>
            {profile.bio?.trim() && (
              <div className="profile-rebuild__about-copy">
                <Bi label={{ py: "Gèrén jièshào", en: "About me" }} align="start" reportable={false} />
                <p><Bi label={{ py: "", en: profile.bio }} align="start" /></p>
              </div>
            )}
            <div className="profile-rebuild__about-row">
              <Bi label={PROFILE.memberSince} align="start" />
              <time dateTime={profile.createdAt.toISOString()}>
                <Bi label={formatProfileDate(profile.createdAt)} align="end" />
              </time>
            </div>
            {profile.nativeSpeaker && (
              <div className="profile-rebuild__about-row">
                <Bi label={{ py: "Mǔyǔ zhě", en: "Native Mandarin speaker" }} align="start" />
                <Bi label={{ py: "Shì", en: "Yes" }} align="end" />
              </div>
            )}
            {profile.spokenLanguages.length > 0 && (
              <div className="profile-rebuild__about-row">
                <Bi label={{ py: "Shuō de yǔyán", en: "Languages spoken" }} align="start" />
                <span><Bi label={{ py: "", en: profile.spokenLanguages.join(", ") }} align="start" /></span>
              </div>
            )}
            {profile.taughtLanguages.length > 0 && (
              <div className="profile-rebuild__about-row">
                <Bi label={{ py: "Jiāo de yǔyán", en: "Languages taught" }} align="start" />
                <span><Bi label={{ py: "", en: profile.taughtLanguages.join(", ") }} align="start" /></span>
              </div>
            )}
            {profile._count.phrases > 0 && (
              <div className="profile-rebuild__about-row">
                <Bi label={PROFILE.learnedPhrases} align="start" />
                <span>{profile._count.phrases}</span>
              </div>
            )}
            {lessonLinks.length > 0 && (
              <div className="profile-rebuild__lesson-list">
                <Bi label={{ py: "Kèchéng liànjiē", en: "Lesson links" }} align="start" />
                {lessonLinks.map((link, index) => (
                  link.href ? (
                    <a
                      key={`${link.value}-${index}`}
                      href={link.href}
                      target={link.external ? "_blank" : undefined}
                      rel={link.external ? "noopener noreferrer" : undefined}
                    >
                      <Bi label={{ py: "", en: link.value }} align="start" />
                    </a>
                  ) : (
                    <span
                      key={`${link.value}-${index}`}
                      className="profile-rebuild__invalid-link"
                      title="This saved lesson link is not a valid web address."
                    >
                      <Bi label={{ py: "", en: link.value }} align="start" />
                    </span>
                  )
                ))}
              </div>
            )}
          </section>

          {!owner && (viewerBlockedProfile || !blockedBetween) && (
            <ProfileBlockButton userId={profile.id} initialBlocked={viewerBlockedProfile} />
          )}
          {owner && (
            <Link href="/me" className="profile-rebuild__manage">
              <Bi label={{ py: "Wǒ de shèzhì", en: "My settings" }} reportable={false} />
            </Link>
          )}
        </aside>

        <section className="profile-rebuild__content">
          {profile.role === "teacher" && (
            <section className="profile-rebuild__card profile-rebuild__teacher-summary">
              <div className="profile-rebuild__teacher-metric">
                <strong className="profile-rebuild__teacher-number">{publicTeacherReplyCount}</strong>
                <Bi label={PROFILE.teacherReplies} />
              </div>
              <div className="profile-rebuild__teacher-metric">
                <strong className="profile-rebuild__teacher-number">{profile.ownedGroups.length}</strong>
                <Bi label={PROFILE.groupsRun} />
              </div>
            </section>
          )}
          <PublicProfileTabsRebuilt
            posts={posts.map(formatPost)}
            voicePosts={voiceItems}
            groups={groups}
            owner={owner}
          />
        </section>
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
    return { value: trimmed, href: null, external: false };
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
      <div className="profile-rebuild__stat">
        <strong>{count}</strong>
        <Bi label={label} />
      </div>
    );
  }

  return (
    <details className="profile-rebuild__stat profile-rebuild__connections">
      <summary>
        <strong>{count}</strong>
        <Bi label={label} />
      </summary>
      <div className="profile-rebuild__connection-list">
        {people.map((person) => (
          <UserProfileLink
            key={person.id}
            userId={person.id}
            name={person.name}
            imageUrl={person.profileImageUrl}
            size={28}
            className="profile-rebuild__connection-link"
          />
        ))}
        {count > people.length && (
          <Bi label={PROFILE.recentConnections(people.length)} align="start" reportable={false} />
        )}
      </div>
    </details>
  );
}
