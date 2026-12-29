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
import { Help } from "@/components/Help";
import { LeavingLink } from "@/components/LeavingLink";
import { LinkedText } from "@/components/LinkedText";
import { PrivateChatInviteButton } from "@/components/PrivateChatInviteButton";
import { BlockedButton } from "@/components/BlockedButton";
import { ProfilePicture } from "@/components/ProfilePicture";
import { ProfileBlockButton } from "@/components/ProfileBlockButton";
import { PublicProfileTabsRebuilt } from "@/components/PublicProfileTabsRebuilt";
import { toVideoCard } from "@/components/VideoCard";
import { UserProfileLink } from "@/components/UserProfileLink";
import { countHelpers, helpLine } from "@/lib/help-line";
import { personKind } from "@/lib/person-kind";
import { hidePicture, ownPrivacy, privacyFor } from "@/lib/privacy";
import prisma from "@/lib/prisma";
import { getChatState } from "@/lib/community-access";
import { followStates } from "@/lib/follow";
import { adminUserId } from "@/lib/admin";
import { fullDateLabel } from "@/lib/dates";
import { mayShareLinks } from "@/lib/link-permission";
import { isSafeLink } from "@/lib/links";
import { postTopic } from "@/lib/post-topic";
import { requireUserId } from "@/lib/session";
import { mayPostVideos, videosOf } from "@/lib/teaching-videos";
import { BLOCKED_NOTICE, FOLLOW_BLOCKED_NOTICE, PRIVATE_PROFILE, PROFILE, T } from "@/lib/ui-text";

// The public profile page. Visitors reach it at /people/[id] (see proxy.ts).
export default async function PublicProfileRebuiltPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const viewerId = await requireUserId();
  // Checked first, so nothing else of a private profile is ever read or sent to a stranger.
  if ((await privacyFor(viewerId, [id])).limited.has(id)) return <PrivateProfile viewerId={viewerId} id={id} />;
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
  const owner = viewerId === profile.id;
  // "See how learners see my profile" in Settings adds ?preview=teaching. Only the owner can use it.
  const wantsPreview = owner && (await searchParams).preview === "teaching";
  // Only the owner sees how many people answered and listened.
  const helpers = { take: owner ? 200 : 0, select: { id: true, teacherId: true } } as const;
  // People in the two lists may have hidden their picture.
  const connections = await privacyFor(viewerId, [...profile.followers.map((item) => item.follower.id), ...profile.following.map((item) => item.following.id)]);
  const privacySwitches = owner ? await ownPrivacy(profile.id) : null;

  const [followState, blocks, posts, voicePosts, voiceResponses, publicPostCount, publicTeacherReplyCount, savedTeacher, adminId] =
    await Promise.all([
      followStates(viewerId, [profile.id]).then((states) => states.get(profile.id) ?? "none"),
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
          responses: helpers,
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
          responses: helpers,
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
      profile.role === "teacher" || wantsPreview
        ? ifReady(() => prisma.teacherProfile.findUnique({ where: { userId: profile.id } }), null)
        : Promise.resolve(null),
      adminUserId(),
    ]);
  const isAdminProfile = adminId === profile.id;
  // Only teachers and the admin may share links. For others, a saved link is plain text.
  const links = mayShareLinks({ role: profile.role, isAdmin: isAdminProfile });
  // Only answers the admin approved are public. The owner may look at them earlier, as a preview.
  const published = profile.role === "teacher" && Boolean(savedTeacher?.publishedAt);
  const teacher = published || wantsPreview ? savedTeacher : null;
  const previewOnly = wantsPreview && teacher !== null && !published;
  // In the preview the person already has the Teacher badge, because that is what learners will see.
  const shownRole = previewOnly ? "teacher" : profile.role;

  const groups = [
    ...profile.ownedGroups.map((group) => ({ ...group, role: "owner" as const })),
    ...profile.groupMemberships.map(({ group }) => ({ ...group, role: "member" as const })),
  ].filter((group, index, all) => all.findIndex((candidate) => candidate.id === group.id) === index);
  const formatPost = (post: (typeof posts)[number]) => ({
    id: post.id,
    authorName: profile.name,
    text: post.text,
    meaning: post.meaning,
    topic: postTopic(post.level, post.createdAt, profile),
    links,
    help: owner ? helpLine(countHelpers(profile.id, post.responses), post._count.voiceFeedback) : null,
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
    topic: null,
    links,
    help: null,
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
  // The Videos tab shows for people who may post videos, and for teachers who already have some.
  const viewerIsAdmin = viewerId === adminId;
  const videos = profile.role === "teacher" || isAdminProfile ? await videosOf(profile.id, owner || viewerIsAdmin) : [];
  const showVideos = videos.length > 0 || (owner && (await mayPostVideos(profile.id)));
  const kind = personKind(shownRole, profile.nativeSpeaker);
  const blockedBetween = blocks.length > 0;
  const viewerBlockedProfile = blocks.some((block) => block.blockerId === viewerId);
  // A person who was blocked reads who did it. The words are the same as on the server.
  const blockNotice = blocks.some((block) => block.blockerId === profile.id) ? FOLLOW_BLOCKED_NOTICE : BLOCKED_NOTICE;
  const chatState = owner || blockedBetween ? null : await getChatState(viewerId, profile, followState === "following");
  const lessonLinks = profile.lessonLinks.map((link) => link.trim()).filter(Boolean);

  const checklist = [
    { done: Boolean(profile.profileImageUrl), label: { py: "Zhàopiàn", en: "Picture" } },
    { done: Boolean(profile.pinyinName?.trim()), label: { py: "Pīnyīn míngzi", en: "Pinyin name" } },
    { done: Boolean(profile.bio?.trim()), label: { py: "Gèrén jièshào", en: "About you" } },
    { done: profile.spokenLanguages.length > 0, label: { py: "Yǔyán", en: "Languages" } },
  ];

  return (
    <div className="profile-rebuild">
      <BackLink href={wantsPreview ? "/me/settings/teaching" : "/community"} />
      {previewOnly && (
        <div className="app-banner" role="status">
          <Bi label={{ py: "Zhè shì yùlǎn, hái méi gōngkāi", en: "This is a preview. Your teaching profile is not public yet. Only you can see it." }} reportable={false} />
        </div>
      )}
      {owner && !previewOnly && (
        <div className="app-banner">
          <Bi label={{ py: "Bié rén kàn dào de zīliào", en: privacySwitches?.privateProfile ? "Your profile is private. Only followers you accepted see it like this." : "This is your profile as others see it" }} reportable={false} />
          <Link href="/me/settings" className="button"><Bi label={{ py: "Shèzhì", en: "Settings" }} reportable={false} /></Link>
        </div>
      )}

      <div className="profile-rebuild__layout">
        <aside className="profile-rebuild__sidebar">
          <section className="profile-rebuild__card profile-rebuild__identity kind-glow" data-kind={kind}>
            <div className="profile-rebuild__avatar kind-ring">
              <ProfilePicture name={profile.name} imageUrl={profile.profileImageUrl} size={90} />
            </div>
            <h1 className="profile-rebuild__name">
              <Bi label={{ py: profile.pinyinName?.trim() ?? "", en: teacher?.displayName ?? profile.name }} align="center" reportable={false} />
            </h1>
            <div className="profile-rebuild__badges">
              <CommunityRoleBadge role={shownRole} nativeSpeaker={profile.nativeSpeaker} />
            </div>
            <div className="profile-rebuild__stats" aria-label={`${PROFILE.profile.py} — ${PROFILE.profile.en}`}>
              <a href="#profile-rebuilt-tab-posts" className="profile-rebuild__stat">
                <strong>{publicPostCount}</strong>
                <Bi label={PROFILE.posts} />
              </a>
              <ConnectionStat
                label={PROFILE.followers}
                count={profile._count.followers}
                people={profile.followers.map(({ follower }) => hidePicture(connections, follower))}
              />
              <ConnectionStat
                label={PROFILE.following}
                count={profile._count.following}
                people={profile.following.map(({ following }) => hidePicture(connections, following))}
              />
            </div>
            {owner ? (
              <div className="profile-rebuild__actions">
                <Link href="/me/settings/profile" className="profile-rebuild__button profile-rebuild__button--primary">
                  <UserPen size={16} aria-hidden="true" />
                  <Bi label={{ py: "Biānjí zīliào", en: "Edit profile" }} reportable={false} />
                </Link>
                <ShareProfileButton userId={profile.id} name={profile.name} />
              </div>
            ) : (
              <>
                {chatState && (
                  <div className="profile-rebuild__actions">
                    <FollowButton userId={profile.id} initial={followState} />
                    <PrivateChatInviteButton userId={profile.id} state={chatState} />
                  </div>
                )}
                {blockedBetween && (
                  <div className="profile-rebuild__actions">
                    <BlockedButton label={T.follow} notice={blockNotice} />
                    <BlockedButton label={T.message} />
                    <Bi label={blockNotice} reportable={false} />
                  </div>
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
              <Link href="/me/settings/profile" className="profile-rebuild__button"><Bi label={{ py: "Tiánxiě", en: "Fill it in" }} reportable={false} /></Link>
            </section>
          )}

          {teacher && (
            <section className="profile-rebuild__card form-stack">
              <h2><Bi label={{ py: "Guānyú lǎoshī", en: "About this teacher" }} /></h2>
              <TeacherDetails profile={teacher} links={links} />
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
                <p><LinkedText text={profile.bio} links={links} /></p>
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
                {lessonLinks.map((link, index) => links && isSafeLink(link)
                  ? <LeavingLink key={index} url={link}>{link}</LeavingLink>
                  : <span key={index} className="profile-rebuild__invalid-link">{link}</span>)}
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
            videos={showVideos ? videos.map((video) => toVideoCard(video)) : null}
            owner={owner}
            kind={kind}
            blocked={blockedBetween}
          />
        </section>
      </div>
    </div>
  );
}

// What a stranger sees of a private profile: the name, the badge, the picture (if allowed) and one line.
// Only these fields are read from the database. The full profile opens after the owner accepts the follow request.
async function PrivateProfile({ viewerId, id }: { viewerId: string; id: string }) {
  const [found, privacy, blocks, followState] = await Promise.all([
    prisma.user.findUnique({ where: { id }, select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } }),
    privacyFor(viewerId, [id]),
    prisma.userBlock.findMany({ where: { OR: [{ blockerId: viewerId, blockedId: id }, { blockerId: id, blockedId: viewerId }] }, select: { blockerId: true } }),
    followStates(viewerId, [id]).then((states) => states.get(id) ?? "none"),
  ]);
  if (!found) notFound();
  const person = hidePicture(privacy, found);
  const blockNotice = blocks.some((block) => block.blockerId === id) ? FOLLOW_BLOCKED_NOTICE : BLOCKED_NOTICE;
  return (
    <div className="profile-rebuild">
      <BackLink href="/community" />
      <section className="profile-rebuild__card profile-rebuild__identity kind-glow" data-kind={personKind(person.role, person.nativeSpeaker)}>
        <div className="profile-rebuild__avatar kind-ring"><ProfilePicture name={person.name} imageUrl={person.profileImageUrl} size={94} /></div>
        <h1 className="profile-rebuild__name">{person.name}</h1>
        <div className="profile-rebuild__badges"><CommunityRoleBadge role={person.role} nativeSpeaker={person.nativeSpeaker} /></div>
        <Bi label={PRIVATE_PROFILE} align="center" reportable={false} />
        <div className="profile-rebuild__actions">
          {blocks.length > 0 ? <><BlockedButton label={T.follow} notice={blockNotice} /><Bi label={blockNotice} reportable={false} /></> : <FollowButton userId={person.id} initial={followState} />}
        </div>
        {blocks.length === 0 && <Help label={followState === "waiting" ? { py: "Děng zhège rén jiēshòu nǐ de qǐngqiú", en: "Your request is waiting for an answer." } : { py: "Diǎn “Guānzhù”, fāsòng qǐngqiú", en: "Tap Follow to ask. After a yes, you see the profile." }} />}
      </section>
      <div className="profile-private-actions">
        <ProfileBlockButton userId={person.id} initialBlocked={blocks.some((block) => block.blockerId === viewerId)} />
      </div>
    </div>
  );
}

// The number of followers or of people followed. A tap opens the names.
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
