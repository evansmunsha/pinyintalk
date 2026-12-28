import "./public-profile.css";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Circle, UserPen } from "lucide-react";
import { BackLink } from "@/components/BackLink";
import { ShareProfileButton } from "@/components/ShareProfileButton";
import { TeacherDetails } from "@/components/TeacherDetails";
import { ifReady } from "@/lib/new-tables";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { FollowButton } from "@/components/FollowButton";
import { PrivateChatInviteButton } from "@/components/PrivateChatInviteButton";
import { ProfileBlockButton } from "@/components/ProfileBlockButton";
import { PublicProfileTabsRebuilt } from "@/components/PublicProfileTabsRebuilt";
import { UserAvatar } from "@/components/UserAvatar";
import { UserProfileLink } from "@/components/UserProfileLink";
import prisma from "@/lib/prisma";
import { getChatState } from "@/lib/community-access";
import { fullDateLabel } from "@/lib/dates";
import { requireUserId } from "@/lib/session";
import { PROFILE, T } from "@/lib/ui-text";

// The public profile page. Visitors reach it at /people/[id] (see proxy.ts).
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
      chatInvitesEnabled: true,
      role: true,
      nativeSpeaker: true,
      proficiencyLevelSetAt: true,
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

  const [viewerFollow, blocks, posts, voicePosts, voiceResponses, publicPostCount, publicTeacherReplyCount, savedTeacher] =
    await Promise.all([
      prisma.follow.findUnique({
        where: { followerId_followingId: { followerId: viewerId, followingId: profile.id } },
        select: { id: true },
      }),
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
      profile.role === "teacher"
        ? ifReady(() => prisma.teacherProfile.findUnique({ where: { userId: profile.id } }), null)
        : Promise.resolve(null),
    ]);
  // Only answers the admin approved are public.
  const teacher = savedTeacher?.publishedAt ? savedTeacher : null;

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
    dateLabel: fullDateLabel(post.createdAt),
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
    dateLabel: fullDateLabel(response.createdAt),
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
  const chatState = owner || blockedBetween ? null : await getChatState(viewerId, profile, Boolean(viewerFollow));
  const lessonLinks = profile.lessonLinks.map(normalizeProfileLink).filter((link) => link.value.length > 0);

  const checklist = [
    { done: Boolean(profile.profileImageUrl), label: { py: "Zhàopiàn", en: "Picture" } },
    { done: Boolean(profile.pinyinName?.trim()), label: { py: "Pīnyīn míngzi", en: "Pinyin name" } },
    { done: Boolean(profile.bio?.trim()), label: { py: "Gèrén jièshào", en: "About you" } },
    { done: profile.spokenLanguages.length > 0, label: { py: "Yǔyán", en: "Languages" } },
  ];

  return (
    <div className="profile-rebuild">
      <BackLink href="/community" />
      {owner && (
        <div className="app-banner">
          <Bi label={{ py: "Bié rén kàn dào de zīliào", en: "This is your profile as others see it" }} reportable={false} />
          <Link href="/me#privacy" className="form-link">Privacy settings</Link>
        </div>
      )}

      <div className="profile-rebuild__layout">
        <aside className="profile-rebuild__sidebar">
          <section className="profile-rebuild__card profile-rebuild__identity">
            <div className="profile-rebuild__avatar">
              <UserAvatar name={profile.name} imageUrl={profile.profileImageUrl} size={94} />
            </div>
            <h1 className="profile-rebuild__name">
              <Bi label={{ py: profile.pinyinName?.trim() ?? "", en: teacher?.displayName ?? profile.name }} align="center" reportable={false} />
            </h1>
            <div className="profile-rebuild__badges">
              <CommunityRoleBadge role={profile.role} nativeSpeaker={profile.nativeSpeaker} />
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
                <Link href="/me/profile" className="profile-rebuild__button profile-rebuild__button--primary">
                  <UserPen size={16} aria-hidden="true" />
                  <Bi label={{ py: "Biānjí zīliào", en: "Edit profile" }} reportable={false} />
                </Link>
                <ShareProfileButton userId={profile.id} name={profile.name} />
              </div>
            ) : (
              <>
                {chatState && (
                  <div className="profile-rebuild__actions">
                    <FollowButton userId={profile.id} initial={Boolean(viewerFollow)} />
                    <PrivateChatInviteButton userId={profile.id} state={chatState} />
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

          {owner && checklist.some((item) => !item.done) && (
            <section className="profile-rebuild__card form-stack">
              <h2><Bi label={{ py: "Wánshàn zīliào", en: "Complete your profile" }} reportable={false} /></h2>
              <ul className="profile-rebuild__checklist">
                {checklist.map((item) => (
                  <li key={item.label.en}>
                    {item.done ? <Check size={16} aria-label="Done" /> : <Circle size={16} aria-label="Not done yet" />}
                    <Bi label={item.label} reportable={false} />
                  </li>
                ))}
              </ul>
              <Link href="/me/profile" className="profile-rebuild__button"><Bi label={{ py: "Tiánxiě", en: "Fill it in" }} reportable={false} /></Link>
            </section>
          )}

          {teacher && (
            <section className="profile-rebuild__card form-stack">
              <h2><Bi label={{ py: "Guānyú lǎoshī", en: "About this teacher" }} /></h2>
              <TeacherDetails profile={teacher} />
            </section>
          )}

          <section className="profile-rebuild__card profile-rebuild__about">
            <h2><Bi label={PROFILE.about} align="start" /></h2>
            {profile.role !== "teacher" && !profile.nativeSpeaker && (
              <div className="profile-rebuild__about-row">
                <Bi label={{ py: "Xuéxí zhōng", en: "Learning" }} align="start" />
                <Bi label={{ py: "Zhōngwén", en: "Mandarin" }} align="end" />
              </div>
            )}
            {profile.role !== "teacher" && !profile.nativeSpeaker && profile.proficiencyLevelSetAt && (
              <div className="profile-rebuild__about-row">
                <Bi label={{ py: "Shuǐpíng gēngxīn", en: "Level updated" }} align="start" />
                <Bi label={fullDateLabel(profile.proficiencyLevelSetAt)} align="end" reportable={false} />
              </div>
            )}
            {!teacher && profile.bio?.trim() && (
              <div className="profile-rebuild__about-copy">
                <Bi label={{ py: "Gèrén jièshào", en: "About me" }} align="start" reportable={false} />
                <p><Bi label={{ py: "", en: profile.bio }} align="start" /></p>
              </div>
            )}
            <div className="profile-rebuild__about-row">
              <Bi label={PROFILE.memberSince} align="start" />
              <time dateTime={profile.createdAt.toISOString()}>
                <Bi label={fullDateLabel(profile.createdAt)} align="end" />
              </time>
            </div>
            {!teacher && profile.spokenLanguages.length > 0 && (
              <div className="profile-rebuild__about-row">
                <Bi label={{ py: "Shuō de yǔyán", en: "Languages spoken" }} align="start" />
                <span><Bi label={{ py: "", en: profile.spokenLanguages.join(", ") }} align="start" /></span>
              </div>
            )}
            {!teacher && profile.taughtLanguages.length > 0 && (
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
            {!teacher && lessonLinks.length > 0 && (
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

          {!owner && (
            <ProfileBlockButton userId={profile.id} initialBlocked={viewerBlockedProfile} />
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
    // Only secure web links become tappable.
    if (url.protocol === "https:") {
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
