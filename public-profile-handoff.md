# Pinyin Talk public profile handoff

This handoff is assembled from the current project source for a UI redesign. Application files are reproduced unchanged below. No environment files, real user records, credentials, API keys, or token values are included. `lib/storage.ts` refers to environment configuration by variable name only. The full Prisma schema is intentionally omitted.

## Files included

### Profile route

1. `app/(app)/people/[id]/page.tsx` - Server-rendered profile page and real Prisma data queries.
2. `app/(app)/people/[id]/profile.module.css` - Scoped profile layout, card, tab, post and audio styles.
3. `components/PublicProfileTabs.tsx` - Posts, Voice and Learning groups tabs, cards and empty states.
4. `app/(app)/people/[id]/loading.tsx` - Loading state for the profile route.
5. `app/(app)/people/[id]/error.tsx` - Profile error and retry state.
6. `app/(app)/people/[id]/not-found.tsx` - Missing-profile state and return link.

### Shared component

7. `components/UserAvatar.tsx` - Profile/avatar image and initial fallback; also used elsewhere.
8. `components/UserProfileLink.tsx` - Links a user name and avatar to /people/[id]; also used elsewhere.
9. `components/CommunityRoleBadge.tsx` - Role and native-speaker badges; also used elsewhere.
10. `components/AudioClip.tsx` - Saved audio playback, progress and optional duration; also used elsewhere.
11. `components/CommunityQuestionReport.tsx` - Post-report button, note form and result states; also used elsewhere.
12. `components/ToneTextInput.tsx` - Text input/textarea with optional tone keyboard; also used elsewhere.
13. `components/ToneKeyboard.tsx` - Tone-mark keyboard used by report text inputs; also used elsewhere.
14. `components/Bi.tsx` - Pinyin-over-English labels and error box; also used throughout the app.
15. `components/Pinyin.tsx` - Syllable parsing and tone-colored pinyin; also used throughout the app.
16. `components/ReportMistake.tsx` - Pinyin mistake-report pop-up used by reportable labels; also used elsewhere.

### Shared shell

17. `components/Navigation.tsx` - Mobile navigation and desktop sidebar surrounding the profile.
18. `components/ThemeToggle.tsx` - Applies and stores the light/dark theme preference.
19. `components/ToneLegend.tsx` - Tone-color help pop-up in the app top bar.
20. `components/PwaInstallButton.tsx` - Install control rendered in the app top bar.
21. `components/SiteFooter.tsx` - Shared footer rendered by the app shell.
22. `app/layout.tsx` - Root layout, initial theme bootstrap and global stylesheet import.
23. `app/(app)/layout.tsx` - Authenticated app shell containing navigation, top bar and footer.

### Shared behavior

24. `app/actions/community-feedback.ts` - Server actions for voice feedback and profile post reports.
25. `app/actions/mistake-reports.ts` - Server actions for Pinyin mistake reports.
26. `app/api/community/audio/[kind]/[id]/route.ts` - Authenticated audio endpoint used by profile playback.
27. `lib/community-audio.ts` - Community audio path and WAV validation helpers.
28. `lib/storage.ts` - Audio storage adapter used by the audio endpoint; contains environment-variable references but no credential values.
29. `lib/session.ts` - Authentication helper used by the app layout.
30. `lib/pinyin.ts` - Pinyin tone-mark and tone-keyboard helpers.
31. `lib/tone-colors.ts` - Tone color tokens and examples used by the tone legend.
32. `lib/ui-text.ts` - Runtime pinyin/English labels, including profile and role labels.

### Reference

33. `profile-labels.md` - Public-profile wording list for Mandarin review; not the runtime label source.

### Shared styling

34. `app/globals.css` - Global theme variables, tone colors, control rules and utility overrides.

## Existing profile behavior, data and privacy

- The route is `app/(app)/people/[id]/page.tsx`, nested in the authenticated app layout. `requireUserId()` redirects unsigned visitors to `/signin`; the profile page itself calls `notFound()` when the requested user does not exist.
- The page currently reads a person's name, avatar URL, membership date, proficiency level, role, native-speaker flag, owned groups, group memberships, follower/following records, and counts. Learned-phrase count is shown only when nonzero. Teacher reply and owned-group counts appear for teachers. No bio, spoken-language, streak, privacy-setting, external-lesson, or owner-checklist fields are read here.
- Public profile posts are newest-first, limited to 30, and queried with `groupId: null`. Voice entries combine public question recordings and teacher responses to questions with `groupId: null`, then sort newest-first and limit to 30. The page builds group cards from owned groups and memberships and deduplicates by group ID; this page query does not apply a group-visibility predicate.
- Post count links to the Posts tab. Follower and Following counts expand native `<details>` lists of up to 50 most recent connections, whose names and avatars link to their profiles. The profile page has no Follow/Chat/Block relationship controls or three-dot menu.
- Post cards can open the community report form. Its server action requires a signed-in user, rejects reporting one's own post, limits the note to 500 characters, and enforces duplicate and daily report limits.
- Profile audio uses saved community WAV recordings. The audio endpoint requires a signed-in session and checks group membership for group audio; profile queries here select non-group content.
- Light/dark state is initialized in the root layout and changed by `ThemeToggle`; global theme and tone variables are in `app/globals.css`. Profile-specific colors are scoped in `profile.module.css`. Runtime labels come from `lib/ui-text.ts`; `profile-labels.md` is the wording review reference.
- The profile page's author names in its post cards are rendered as text, not profile links. Existing profile links are used in the follower/following lists. No owner-specific view or profile-edit action is present in this route.

## Files that may be needed for later backend changes

This handoff is for UI redesign and omits the Prisma schema. If a redesign changes relationship eligibility, blocking, invitations, group visibility, or profile fields, inspect the corresponding current data models and server actions/access helpers before implementing; do not infer those behaviors from this UI bundle.

## Complete source contents

### `app/(app)/people/[id]/page.tsx`

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { PublicProfileTabs } from "@/components/PublicProfileTabs";
import { UserAvatar } from "@/components/UserAvatar";
import { UserProfileLink } from "@/components/UserProfileLink";
import styles from "./profile.module.css";
import prisma from "@/lib/prisma";
import { PROFILE, PROFILE_LEVELS } from "@/lib/ui-text";

export default async function PublicProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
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
                  <Bi label={PROFILE.level} reportable={false} />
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
          </section>

          <section className={`${styles.card} ${styles.aboutCard}`}>
            <h2 className={styles.sectionTitle}><Bi label={PROFILE.about} align="start" reportable={false} /></h2>
            <div className={styles.aboutRow}>
              <Bi label={PROFILE.memberSince} align="start" reportable={false} />
              <time dateTime={profile.createdAt.toISOString()}>
                {profile.createdAt.toLocaleDateString("en", { year: "numeric", month: "long" })}
              </time>
            </div>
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
```

### `app/(app)/people/[id]/profile.module.css`

```css
.profilePage {
  --pt-card: #fafbfc;
  --pt-button: #f1f3f4;
  --pt-line: #c8d0d6;
  --pt-text: #243039;
  --pt-muted: #58666e;
  --pt-accent: #236b48;
  --tone-first: #1e61a4;
  --tone-second: #236b48;
  --tone-third: #7546a0;
  --tone-fourth: #ae4444;
  --tone-neutral: #58666e;
  width: 100%;
  max-width: 1040px;
  margin-inline: auto;
  color: var(--pt-text);
}

:root[data-theme="dark"] .profilePage {
  --pt-card: #1d2731;
  --pt-button: #25323b;
  --pt-line: #3b4b56;
  --pt-text: #f2f5f5;
  --pt-muted: #b7c3c7;
  --pt-accent: #81dfa9;
  --tone-first: #8bc3ff;
  --tone-second: #81dfa9;
  --tone-third: #d8aeff;
  --tone-fourth: #ffaba3;
  --tone-neutral: #b7c3c7;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) .profilePage {
    --pt-card: #1d2731;
    --pt-button: #25323b;
    --pt-line: #3b4b56;
    --pt-text: #f2f5f5;
    --pt-muted: #b7c3c7;
    --pt-accent: #81dfa9;
    --tone-first: #8bc3ff;
    --tone-second: #81dfa9;
    --tone-third: #d8aeff;
    --tone-fourth: #ffaba3;
    --tone-neutral: #b7c3c7;
  }
}

.backLink {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  margin-bottom: 16px;
  color: var(--pt-accent);
  text-decoration: none;
}

.profileLayout {
  display: grid;
  grid-template-columns: minmax(0, 36%) minmax(0, 1fr);
  align-items: start;
  gap: 22px;
}

.profileLeft {
  position: sticky;
  top: 20px;
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 14px;
}

.profileRight {
  min-width: 0;
}

.teacherSummary {
  display: flex;
  flex-wrap: wrap;
  gap: 20px 28px;
  margin-bottom: 15px;
}

.teacherMetric {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
}

.card {
  min-width: 0;
  padding: 20px;
  border: 1px solid var(--pt-line);
  border-radius: 12px;
  background: var(--pt-card);
  color: var(--pt-text);
}

.identityCard {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.identityCard > span {
  font-size: 36px;
}

.profileName {
  max-width: 100%;
  margin-top: 10px;
  overflow-wrap: anywhere;
  font-size: 25px;
  font-weight: 700;
  line-height: 1.2;
}

.badges {
  display: flex;
  max-width: 100%;
  justify-content: center;
  margin-top: 12px;
  gap: 6px;
}

.badges > span > span {
  border: 1px solid var(--pt-line);
  border-radius: 8px;
  background: var(--pt-button);
  color: var(--pt-text);
}

.profileMeta {
  display: flex;
  width: 100%;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 16px;
  color: var(--pt-muted);
  font-size: 14px;
}

.metaItem {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 4px 8px;
}

.stats {
  display: grid;
  width: 100%;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid var(--pt-line);
}

.stat {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  color: var(--pt-muted);
  font-size: 12px;
}

.statValue {
  color: var(--pt-text);
  font-size: 17px;
  font-weight: 700;
}

.statLink {
  display: flex;
  min-height: 44px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  color: inherit;
  text-decoration: none;
}

.statDetails > summary {
  display: flex;
  min-height: 44px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  list-style: none;
  text-align: center;
}

.statDetails > summary::-webkit-details-marker {
  display: none;
}

.connectionList {
  display: flex;
  max-height: 16rem;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
  padding-top: 10px;
}

.connectionLink {
  justify-content: flex-start;
  font-size: 14px;
  text-align: left;
}

.aboutCard {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.sectionTitle {
  font-size: 18px;
  font-weight: 700;
}

.aboutRow {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  min-width: 0;
  align-items: center;
  gap: 8px 12px;
  border-top: 1px solid var(--pt-line);
  padding-top: 11px;
  color: var(--pt-muted);
  font-size: 13px;
}

.aboutRow > :last-child {
  max-width: 12rem;
  margin-left: auto;
  overflow-wrap: anywhere;
  color: var(--pt-text);
  text-align: right;
}

.tabsSection {
  min-width: 0;
}

.tabs {
  display: flex;
  min-width: 0;
  gap: 25px;
  overflow-x: auto;
  border-bottom: 1px solid var(--pt-line);
  scrollbar-width: thin;
}

.profilePage .tab {
  display: flex;
  min-width: max-content;
  min-height: 55px;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  padding: 8px 1px;
  border: 0 !important;
  border-bottom: 2px solid transparent !important;
  border-radius: 0;
  background: transparent !important;
  color: var(--pt-muted) !important;
}

.profilePage .tab:hover {
  border-bottom-color: var(--pt-line) !important;
}

.profilePage .tabActive {
  border-bottom-color: var(--tone-second) !important;
  color: var(--pt-text) !important;
}

.tabPanel {
  min-width: 0;
  padding-top: 15px;
}

.postList,
.groupList {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 12px;
}

.postCard {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.postMeta,
.postFooter {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  color: var(--pt-muted);
  font-size: 13px;
}

.postMeta {
  align-items: flex-start;
}

.postAuthor {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
}

.postAuthorName {
  overflow-wrap: anywhere;
  color: var(--pt-text);
  font-size: 13px;
  font-weight: 700;
}

.postTime {
  flex: none;
  color: var(--pt-muted);
  font-size: 12px;
  text-align: right;
}

.levelLabel {
  font-size: 12px;
}

.postText {
  overflow-wrap: anywhere;
  font-size: 15px;
  line-height: 1.5;
}

.postMeaning {
  overflow-wrap: anywhere;
  color: var(--pt-muted);
  font-size: 14px;
}

.postFooter {
  justify-content: flex-start;
  border-top: 1px solid var(--pt-line);
  padding-top: 10px;
}

.postCard > button {
  display: grid !important;
  min-height: 44px;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  border: 1px solid var(--pt-line) !important;
  border-radius: 8px;
  background: var(--pt-button) !important;
  color: var(--pt-text) !important;
  padding: 8px 10px;
}

.postCard > button > span:first-child {
  min-width: 0;
  overflow-wrap: anywhere;
  font-size: 12px;
}

.postCard > button > span:first-child > span:first-child {
  display: inline-flex;
  width: 32px;
  height: 32px;
  flex: none;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--pt-line);
  border-radius: 50%;
  background: var(--pt-card);
}

.postCard > button > span:first-child > span:nth-child(2) {
  min-width: 0;
}

.postCard > button > span:nth-child(2) {
  height: 20px !important;
  background: repeating-linear-gradient(90deg, var(--pt-muted) 0 2px, transparent 2px 6px) !important;
  opacity: 0.55;
}

.postCard > button > span:nth-child(2) > span {
  background: var(--tone-second) !important;
}

.postCard > button > span:nth-child(3) {
  white-space: nowrap;
}

.postFooter > div {
  margin-left: auto;
}

.postFooter > div > button {
  display: inline-flex;
  width: 44px;
  min-width: 44px;
  height: 44px;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  border: 1px solid transparent !important;
  border-radius: 8px;
  background: transparent !important;
  color: var(--pt-muted) !important;
  padding: 0;
}

.postFooter > div > button:hover {
  border-color: var(--pt-line) !important;
  background: var(--pt-button) !important;
  color: var(--pt-text) !important;
}

.postCard > button:focus-visible,
.postFooter > div > button:focus-visible {
  outline: 2px solid var(--tone-second);
  outline-offset: 2px;
}

.groupCard {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.groupInfo {
  min-width: 0;
  flex: 1 1 14rem;
}

.groupName,
.groupDescription {
  overflow-wrap: anywhere;
}

.groupName {
  font-size: 18px;
  font-weight: 700;
}

.groupDescription {
  margin-top: 4px;
  color: var(--pt-muted);
  font-size: 14px;
}

.groupLink {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  padding: 6px 12px;
  border: 1px solid var(--pt-line);
  border-radius: 8px;
  color: var(--pt-text);
  text-decoration: none;
}

.emptyState {
  display: flex;
  min-height: 180px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 20px;
  border: 1px dashed var(--pt-line);
  border-radius: 12px;
  color: var(--pt-muted);
  text-align: center;
}

.emptyIcon {
  color: var(--pt-accent);
  font-size: 28px;
}

@media (max-width: 820px) {
  .backLink {
    margin-bottom: 12px;
  }

  .profileLayout {
    grid-template-columns: minmax(0, 1fr);
  }

  .profileLeft {
    position: static;
  }

  .card {
    padding: 18px;
  }
}

@media (max-width: 380px) {
  .profilePage .tab {
    padding-inline: 8px;
  }

  .postMeta {
    align-items: flex-start;
  }

  .levelLabel {
    margin-left: 0;
  }
}
```

### `components/PublicProfileTabs.tsx`

```tsx
"use client";

import Link from "next/link";
import { useState } from "react";
import { AudioClip } from "@/components/AudioClip";
import { Bi } from "@/components/Bi";
import { CommunityQuestionReport } from "@/components/CommunityQuestionReport";
import { Pinyin } from "@/components/Pinyin";
import styles from "@/app/(app)/people/[id]/profile.module.css";
import { COMMUNITY_LEVEL_LABELS, PROFILE } from "@/lib/ui-text";

type PublicPost = {
  id: string;
  authorName: string;
  text: string;
  meaning: string | null;
  level: string | null;
  createdAt: string;
  dateLabel: string;
  audioSrc: string | null;
  reportQuestionId: string | null;
  replyCount: number | null;
  feedbackCount: number | null;
};

type PublicGroup = {
  id: string;
  name: string;
  description: string;
  role: "owner" | "member";
};

export function PublicProfileTabs({
  posts,
  voicePosts,
  groups,
}: {
  posts: PublicPost[];
  voicePosts: PublicPost[];
  groups: PublicGroup[];
}) {
  const [activeTab, setActiveTab] = useState<"posts" | "voice" | "groups">("posts");
  const tabs = [
    { id: "posts" as const, label: PROFILE.posts },
    { id: "voice" as const, label: PROFILE.voice },
    { id: "groups" as const, label: PROFILE.learningGroups },
  ];

  return (
    <section className={styles.tabsSection}>
      <div className={styles.tabs} role="tablist" aria-label={`${PROFILE.profileTabs.py} — ${PROFILE.profileTabs.en}`}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`profile-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls="profile-panel"
            tabIndex={activeTab === tab.id ? 0 : -1}
            className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ""}`}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(event) => {
              const index = tabs.findIndex((item) => item.id === tab.id);
              let nextIndex = index;
              if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
              else if (event.key === "ArrowLeft") nextIndex = (index + tabs.length - 1) % tabs.length;
              else if (event.key === "Home") nextIndex = 0;
              else if (event.key === "End") nextIndex = tabs.length - 1;
              if (nextIndex !== index) {
                event.preventDefault();
                const nextTab = tabs[nextIndex];
                setActiveTab(nextTab.id);
                document.getElementById(`profile-tab-${nextTab.id}`)?.focus();
              }
            }}
          >
            <Bi label={tab.label} reportable={false} />
          </button>
        ))}
      </div>
      <div
        id="profile-panel"
        role="tabpanel"
        aria-labelledby={`profile-tab-${activeTab}`}
        tabIndex={0}
        className={styles.tabPanel}
      >
        {activeTab === "posts" && (
          posts.length ? (
            <div className={styles.postList}>
              {posts.map((post) => <PostCard key={post.id} post={post} />)}
            </div>
          ) : <EmptyState label={PROFILE.noPosts} icon="▤" />
        )}
        {activeTab === "voice" && (
          voicePosts.length ? (
            <div className={styles.postList}>
              {voicePosts.map((post) => <PostCard key={post.id} post={post} voice />)}
            </div>
          ) : <EmptyState label={PROFILE.noVoice} icon="♪" />
        )}
        {activeTab === "groups" && (
          groups.length ? (
            <div className={styles.groupList}>
              {groups.map((group) => (
                <article key={group.id} className={`${styles.card} ${styles.groupCard}`}>
                  <div className={styles.groupInfo}>
                    <h2 className={styles.groupName}>{group.name}</h2>
                    <p className={styles.groupDescription}>{group.description}</p>
                  </div>
                  <Bi label={group.role === "owner" ? PROFILE.ownedGroup : PROFILE.memberGroup} align="start" reportable={false} />
                  <Link href={`/community/groups/${encodeURIComponent(group.id)}`} className={styles.groupLink}>
                    <Bi label={PROFILE.viewGroup} reportable={false} />
                  </Link>
                </article>
              ))}
            </div>
          ) : <EmptyState label={PROFILE.noGroups} icon="◌" />
        )}
      </div>
    </section>
  );
}

function PostCard({ post, voice = false }: { post: PublicPost; voice?: boolean }) {
  return (
    <article className={`${styles.card} ${styles.postCard}`}>
      <div className={styles.postMeta}>
        <div className={styles.postAuthor}>
          <span className={styles.postAuthorName}>{post.authorName}</span>
          {post.level && <span className={styles.levelLabel}><Bi label={COMMUNITY_LEVEL_LABELS[post.level] ?? PROFILE.otherLevel} reportable={false} /></span>}
        </div>
        <time className={styles.postTime} dateTime={post.createdAt}>{post.dateLabel}</time>
      </div>
      {post.text && <p className={styles.postText}><Pinyin text={post.text} reportable={false} /></p>}
      {post.meaning && <p className={styles.postMeaning}>{post.meaning}</p>}
      {post.audioSrc && (
        <AudioClip
          src={post.audioSrc}
          label={PROFILE.playVoice}
          pauseLabel={PROFILE.pauseVoice}
          showDuration
          compact
        />
      )}
      <div className={styles.postFooter}>
        {post.replyCount !== null && <Bi label={PROFILE.replies(post.replyCount)} align="start" reportable={false} />}
        {voice && post.feedbackCount !== null && <Bi label={PROFILE.feedback(post.feedbackCount)} align="start" reportable={false} />}
        {post.reportQuestionId && <CommunityQuestionReport questionId={post.reportQuestionId} compact />}
      </div>
    </article>
  );
}

function EmptyState({ label, icon }: { label: { py: string; en: string }; icon: string }) {
  return (
    <div className={styles.emptyState}>
      <span className={styles.emptyIcon} aria-hidden="true">{icon}</span>
      <Bi label={label} />
    </div>
  );
}
```

### `app/(app)/people/[id]/loading.tsx`

```tsx
import { Bi } from "@/components/Bi";
import { PROFILE } from "@/lib/ui-text";

export default function LoadingProfile() {
  return (
    <div className="mx-auto w-full max-w-5xl" role="status" aria-live="polite">
      <div className="mb-4"><Bi label={PROFILE.loading} align="start" /></div>
      <div className="grid gap-5 md:grid-cols-[36%_1fr]" aria-hidden="true">
        <div className="h-64 animate-pulse rounded-xl border border-stone-300 bg-white" />
        <div className="h-80 animate-pulse rounded-xl border border-stone-300 bg-white" />
      </div>
    </div>
  );
}
```

### `app/(app)/people/[id]/error.tsx`

```tsx
"use client";

import { Bi } from "@/components/Bi";
import { PROFILE } from "@/lib/ui-text";

export default function ProfileError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="space-y-4 rounded-xl border border-stone-300 bg-white p-6">
      <p role="alert"><Bi label={PROFILE.profileLoadError} align="start" /></p>
      <button type="button" onClick={reset} className="min-h-11 rounded-lg border border-stone-300 px-4">
        <Bi label={PROFILE.tryAgain} reportable={false} />
      </button>
    </div>
  );
}
```

### `app/(app)/people/[id]/not-found.tsx`

```tsx
import Link from "next/link";
import { Bi } from "@/components/Bi";
import { PROFILE } from "@/lib/ui-text";

export default function ProfileNotFound() {
  return (
    <div className="space-y-4 rounded-xl border border-stone-300 bg-white p-6 text-center">
      <h1 className="text-xl font-semibold"><Bi label={PROFILE.profileNotFound} /></h1>
      <Link href="/community" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-stone-300 px-4">
        <Bi label={PROFILE.backToCommunity} reportable={false} />
      </Link>
    </div>
  );
}
```

### `components/UserAvatar.tsx`

```tsx
import Image from "next/image";

export function UserAvatar({
  name,
  imageUrl,
  size = 40,
}: {
  name: string;
  imageUrl: string | null;
  size?: number;
}) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-100 font-semibold text-teal-800"
      style={{ width: size, height: size }}
      aria-label={name}
    >
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt=""
          width={size}
          height={size}
          unoptimized
          className="h-full w-full object-cover"
        />
      ) : (
        name.trim().charAt(0).toUpperCase() || "?"
      )}
    </span>
  );
}
```

### `components/UserProfileLink.tsx`

```tsx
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
```

### `components/CommunityRoleBadge.tsx`

```tsx
import { Bi } from "@/components/Bi";
import { COMMUNITY_ROLE_LABELS } from "@/lib/ui-text";

type Role = "beginner" | "learner" | "advanced" | "teacher";

const ROLE_COLORS: Record<Role, string> = {
  beginner: "bg-sky-100 text-sky-900",
  learner: "bg-teal-100 text-teal-900",
  advanced: "bg-violet-100 text-violet-900",
  teacher: "bg-amber-100 text-amber-950",
};

export function CommunityRoleBadge({
  role,
  nativeSpeaker = false,
  reportable = true,
}: {
  role: string;
  nativeSpeaker: boolean;
  reportable?: boolean;
}) {
  const resolvedRole = isRole(role) ? role : "beginner";
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${ROLE_COLORS[resolvedRole]}`}>
        <Bi label={COMMUNITY_ROLE_LABELS[resolvedRole]} reportable={reportable} />
      </span>
      {nativeSpeaker && (
        <span className="inline-flex rounded-full bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-900">
          <Bi label={COMMUNITY_ROLE_LABELS.nativeSpeaker} reportable={reportable} />
        </span>
      )}
    </span>
  );
}

function isRole(role: string): role is Role {
  return Object.prototype.hasOwnProperty.call(ROLE_COLORS, role);
}
```

### `components/AudioClip.tsx`

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { Bi } from "@/components/Bi";
import { PROFILE, type Label } from "@/lib/ui-text";

// Only one clip plays at a time.
let current: HTMLAudioElement | null = null;

// Plays a saved audio file (never calls Gemini) with a progress bar.
export function AudioClip({
  src,
  nextSrc,
  label,
  pauseLabel,
  showDuration = false,
  compact = false,
  dark = false,
}: {
  src: string | null;
  nextSrc?: string | null;
  label: Label;
  pauseLabel?: Label;
  showDuration?: boolean;
  compact?: boolean;
  dark?: boolean;
}) {
  const el = useRef<HTMLAudioElement | null>(null);
  const sources = useRef<string[]>([src, nextSrc].filter((source): source is string => !!source));
  const sourceIndex = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [durationInfo, setDurationInfo] = useState<{ src: string; seconds: number } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    sources.current = [src, nextSrc].filter((source): source is string => !!source);
    sourceIndex.current = 0;
    if (el.current) {
      el.current.pause();
      if (src) el.current.src = src;
      else el.current.removeAttribute("src");
    }
  }, [src, nextSrc]);

  useEffect(() => {
    return () => {
      el.current?.pause();
      if (current === el.current) current = null;
    };
  }, []);

  function toggle() {
    if (!src) return;
    if (!el.current) {
      const audio = new Audio(src);
      audio.preload = "auto";
      audio.onplay = () => setPlaying(true);
      audio.onpause = () => setPlaying(false);
      audio.onended = () => {
        const nextIndex = sourceIndex.current + 1;
        if (nextIndex < sources.current.length) {
          sourceIndex.current = nextIndex;
          setProgress(0);
          audio.src = sources.current[nextIndex];
          audio.play().catch(() => setFailed(true));
        } else {
          sourceIndex.current = 0;
          setPlaying(false);
          setProgress(0);
        }
      };
      audio.onloadedmetadata = () => {
        const activeSource = sources.current[sourceIndex.current];
        if (activeSource && Number.isFinite(audio.duration)) {
          setDurationInfo({ src: activeSource, seconds: audio.duration });
        }
      };
      audio.ontimeupdate = () => setProgress(audio.duration ? audio.currentTime / audio.duration : 0);
      audio.onerror = () => setFailed(true);
      el.current = audio;
    }
    if (el.current.paused) {
      if (current && current !== el.current) current.pause();
      current = el.current;
      if (el.current.ended) {
        sourceIndex.current = 0;
        el.current.src = sources.current[0];
      }
      el.current.play().catch(() => setFailed(true));
    } else {
      el.current.pause();
    }
  }

  const base = dark ? "border-white/40 bg-white/15 text-white" : "border-stone-300 bg-white text-stone-800";
  const track = dark ? "bg-white/30" : "bg-stone-200";
  const bar = dark ? "bg-white" : "bg-teal-600";
  const duration = durationInfo?.src === src ? durationInfo.seconds : null;

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={!src || failed}
      aria-pressed={playing}
      className={`flex min-h-11 w-full ${compact ? "profile-audio-compact" : "flex-col justify-center gap-1 rounded-xl border px-3 py-1.5"} text-left disabled:opacity-50 ${base}`}
    >
      <span className={`flex items-center gap-2 ${compact ? "profile-audio-controls" : ""}`}>
        <span aria-hidden>{playing ? "⏸" : "▶"}</span>
        <Bi label={playing ? pauseLabel ?? label : label} align="start" reportable={false} />
        {showDuration && duration !== null && !compact && (
          <span className="ml-auto text-xs opacity-75" aria-label={`${PROFILE.duration.py} — ${PROFILE.duration.en} ${formatDuration(duration)}`}>
            {formatDuration(duration)}
          </span>
        )}
      </span>
      <span className={`block h-1.5 w-full overflow-hidden rounded-full ${compact ? "profile-audio-track" : ""} ${track}`} aria-hidden>
        <span className={`block h-full rounded-full ${bar}`} style={{ width: `${Math.round(progress * 100)}%` }} />
      </span>
      {showDuration && duration !== null && compact && (
        <span className="profile-audio-duration text-xs opacity-75" aria-label={`${PROFILE.duration.py} — ${PROFILE.duration.en} ${formatDuration(duration)}`}>
          {formatDuration(duration)}
        </span>
      )}
    </button>
  );
}

function formatDuration(seconds: number): string {
  const totalSeconds = Math.round(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  return `${minutes}:${String(totalSeconds % 60).padStart(2, "0")}`;
}
```

### `components/CommunityQuestionReport.tsx`

```tsx
"use client";

import { useId, useState, useTransition } from "react";
import { reportCommunityQuestionAction } from "@/app/actions/community-feedback";
import { Bi, ErrorBox } from "@/components/Bi";
import { ToneTextInput } from "@/components/ToneTextInput";
import { PROFILE } from "@/lib/ui-text";

export function CommunityQuestionReport({ questionId, compact = false }: { questionId: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const noteInputId = useId();
  return (
    <div className={`space-y-2 ${compact ? "profile-report" : ""}`}>
      {!sent && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label={compact ? `${PROFILE.reportPost.py} — ${PROFILE.reportPost.en}` : undefined}
          title={compact ? `${PROFILE.reportPost.py} — ${PROFILE.reportPost.en}` : undefined}
          className={`${compact ? "profile-report-trigger" : "min-h-9 rounded-lg px-2 text-xs text-stone-600 hover:bg-amber-50"}`}
        >
          {compact ? (
            <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 14V2m1 1h8l-2 2 2 2H4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : <Bi label={PROFILE.reportPost} reportable={false} />}
        </button>
      )}
      {open && !sent && (
        <form onSubmit={(event) => {
          event.preventDefault();
          setMessage("");
          start(async () => {
            const result = await reportCommunityQuestionAction({ questionId, note });
            if (result.ok) {
              setSent(true);
              setOpen(false);
            } else setMessage(result.error);
          });
        }} className="space-y-2 rounded-lg bg-amber-50 p-3">
          <div className="block">
            <label htmlFor={noteInputId}>
              <Bi label={PROFILE.reportNote} align="start" className="mb-1 text-sm" />
            </label>
            <ToneTextInput
              as="textarea"
              value={note}
              onChange={setNote}
              defaultOpen={false}
              inputProps={{ id: noteInputId, maxLength: 500, rows: 2, className: "w-full rounded-lg border border-stone-300 bg-white p-2" }}
            />
          </div>
          <ErrorBox message={message} />
          <button disabled={pending} className="min-h-10 rounded-lg bg-amber-800 px-4 text-white">
            <Bi label={pending ? PROFILE.sending : PROFILE.sendReport} reportable={false} />
          </button>
        </form>
      )}
      {sent && <p role="status" className="text-xs text-emerald-800"><Bi label={PROFILE.reportSent} align="start" /></p>}
    </div>
  );
}
```

### `components/ToneTextInput.tsx`

```tsx
"use client";

import { useId, useRef, useSyncExternalStore, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { ToneKeyboard } from "@/components/ToneKeyboard";
import { insertToneAtCursor } from "@/lib/pinyin";

const STORAGE_KEY = "pinyin-talk-tone-keyboard-visible";
const CHANGE_EVENT = "pinyin-talk-tone-keyboard-preference-change";
let memoryPreference: string | null = null;

function getSavedPreference() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? memoryPreference;
  } catch (error) {
    console.error("[tone-keyboard] saved preference could not be read:", error);
    return memoryPreference;
  }
}

function subscribeToPreference(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function getServerPreference() {
  return null;
}

type SharedProps = {
  value: string;
  onChange: (value: string) => void;
  defaultOpen?: boolean;
  wrapperClassName?: string;
};

type InputProps = SharedProps & {
  as?: "input";
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type">;
};

type TextareaProps = SharedProps & {
  as: "textarea";
  inputProps?: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange">;
};

export function ToneTextInput(props: InputProps | TextareaProps) {
  const {
    value,
    onChange,
    defaultOpen = true,
    wrapperClassName = "",
  } = props;
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const panelId = useId();
  const savedPreference = useSyncExternalStore(subscribeToPreference, getSavedPreference, getServerPreference);
  const keyboardOpen = savedPreference === "true" || (savedPreference !== "false" && defaultOpen);

  function setKeyboardPreference(open: boolean) {
    memoryPreference = String(open);
    try {
      localStorage.setItem(STORAGE_KEY, memoryPreference);
    } catch (error) {
      console.error("[tone-keyboard] preference could not be saved:", error);
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  function insertAtCursor(letter: string) {
    const element = inputRef.current;
    const start = element?.selectionStart ?? value.length;
    const end = element?.selectionEnd ?? start;
    const insertion = insertToneAtCursor(value, start, end, letter);
    onChange(insertion.text);
    requestAnimationFrame(() => {
      const current = inputRef.current;
      current?.focus();
      current?.setSelectionRange(insertion.cursor, insertion.cursor);
    });
  }

  function backspaceAtCursor() {
    const element = inputRef.current;
    if (!element) return;
    const start = element.selectionStart ?? value.length;
    const end = element.selectionEnd ?? start;
    if (start === 0 && end === 0) return;
    const from = start === end ? start - 1 : start;
    onChange(`${value.slice(0, from)}${value.slice(end)}`);
    requestAnimationFrame(() => {
      const current = inputRef.current;
      current?.focus();
      current?.setSelectionRange(from, from);
    });
  }

  return (
    <div className={`space-y-2 ${wrapperClassName}`}>
      {props.as === "textarea" ? (
        <textarea
          {...props.inputProps}
          ref={(element) => { inputRef.current = element; }}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          {...props.inputProps}
          ref={(element) => { inputRef.current = element; }}
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      <ToneKeyboard
        open={keyboardOpen}
        panelId={panelId}
        onOpenChange={setKeyboardPreference}
        onInsert={insertAtCursor}
        onBackspace={backspaceAtCursor}
      />
    </div>
  );
}
```

### `components/ToneKeyboard.tsx`

```tsx
"use client";

import { useState } from "react";
import { Bi } from "@/components/Bi";
import { Pinyin } from "@/components/Pinyin";

const VOWELS = ["a", "e", "i", "o", "u", "ü"] as const;
type Vowel = (typeof VOWELS)[number];
type Tone = 1 | 2 | 3 | 4 | 5;

const LETTERS: Record<Vowel, readonly [string, string, string, string, string]> = {
  a: ["ā", "á", "ǎ", "à", "a"],
  e: ["ē", "é", "ě", "è", "e"],
  i: ["ī", "í", "ǐ", "ì", "i"],
  o: ["ō", "ó", "ǒ", "ò", "o"],
  u: ["ū", "ú", "ǔ", "ù", "u"],
  ü: ["ǖ", "ǘ", "ǚ", "ǜ", "ü"],
};

const TONE_VARIABLE: Record<Tone, string> = {
  1: "--tone-first",
  2: "--tone-second",
  3: "--tone-third",
  4: "--tone-fourth",
  5: "--tone-neutral",
};

function ToneCurve({ tone }: { tone: Tone }) {
  const paths: Record<Tone, string> = {
    1: "M2 8 L14 8",
    2: "M2 12 Q8 12 14 3",
    3: "M2 4 Q4 12 8 12 Q12 12 14 4",
    4: "M2 3 L14 12",
    5: "M2 8 L14 8",
  };
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke={`var(${TONE_VARIABLE[tone]})`} strokeLinecap="round" strokeWidth="2">
      <path d={paths[tone]} />
    </svg>
  );
}

export function ToneKeyboard({
  open,
  panelId,
  onOpenChange,
  onInsert,
  onBackspace,
}: {
  open: boolean;
  panelId: string;
  onOpenChange: (open: boolean) => void;
  onInsert: (letter: string) => void;
  onBackspace: () => void;
}) {
  const [activeVowel, setActiveVowel] = useState<Vowel | null>(null);

  function toggle() {
    onOpenChange(!open);
    setActiveVowel(null);
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Hide tone keyboard" : "Show tone keyboard"}
        onClick={toggle}
        className="flex min-h-11 items-center gap-2 rounded-xl border border-stone-300 bg-white px-3 text-left"
      >
        <span aria-hidden="true" className="text-xl">⌨</span>
        <Bi label={{ py: "shēngdiào jiànpán", en: "Tone keyboard" }} align="start" className="text-sm" />
      </button>
      <section id={panelId} hidden={!open} aria-label="Tone keyboard" className="space-y-2 rounded-xl border border-stone-200 bg-white p-2">
        <div className="flex flex-wrap gap-2">
          {VOWELS.map((vowel) => (
            <button
              type="button"
              key={vowel}
              aria-pressed={activeVowel === vowel}
              aria-controls={`${panelId}-tones`}
              aria-label={`Choose a tone for ${vowel}`}
              onClick={() => setActiveVowel(activeVowel === vowel ? null : vowel)}
              className={`min-h-11 min-w-11 rounded-lg border px-3 text-lg font-semibold ${activeVowel === vowel ? "border-teal-700" : "border-stone-300"} bg-stone-50`}
            >
              <Pinyin text={vowel} reportable={false} />
            </button>
          ))}
          <button type="button" onClick={onBackspace} aria-label="Backspace" className="min-h-11 min-w-11 rounded-lg border border-stone-300 bg-stone-50 px-3 text-lg">
            ⌫
          </button>
        </div>
        <div id={`${panelId}-tones`} role="group" aria-label={activeVowel ? `${activeVowel} tone choices` : "Tone choices"} hidden={!activeVowel} className="flex flex-wrap gap-2">
          {activeVowel ? LETTERS[activeVowel].map((letter, index) => {
            const tone = (index + 1) as Tone;
            return (
              <button
                type="button"
                aria-label={`${letter}, tone ${tone === 5 ? "neutral" : tone}`}
                key={letter}
                onClick={() => { onInsert(letter); setActiveVowel(null); }}
                className="flex min-h-11 min-w-11 flex-col items-center justify-center rounded-lg border border-stone-200 bg-white text-lg font-semibold"
              >
                <Pinyin text={letter} reportable={false} />
                <ToneCurve tone={tone} />
              </button>
            );
          }) : null}
        </div>
      </section>
    </div>
  );
}
```

### `components/Bi.tsx`

```tsx
import { errorLabel, type Label } from "@/lib/ui-text";
import { Pinyin } from "@/components/Pinyin";
import { ReportMistake } from "@/components/ReportMistake";

// Pinyin on top (larger), English meaning underneath (smaller). Size follows the parent text size.
export function Bi({
  label,
  align = "center",
  className = "",
  reportable = true,
}: {
  label: Label;
  align?: "center" | "start";
  className?: string;
  reportable?: boolean;
}) {
  return (
    <span
    
      className={`flex flex-col leading-snug ${align === "center" ? "items-center text-center" : "items-start text-left"} ${className}`}
    >
      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
        <span className="wrap-break-word text-[1.05em] font-semibold"><Pinyin text={label.py} reportable={false} /></span>
        {reportable && <ReportMistake exactText={`${label.py}\n${label.en}`} />}
      </span>
      <span className="wrap-break-word text-[0.72em] font-normal opacity-75">{label.en}</span>
    </span>
  );
}

// Error message with a pinyin headline and the English reason beneath.
export function ErrorBox({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-red-800">
      <Bi label={errorLabel(message)} align="start" />
    </div>
  );
}
```

### `components/Pinyin.tsx`

```tsx
import { ReportMistake } from "@/components/ReportMistake";

const TONE_OF: Record<string, 1 | 2 | 3 | 4> = {};
const MARKS: [string, string][] = [
  ["aeiouü", "āēīōūǖ"],
  ["aeiouü", "áéíóúǘ"],
  ["aeiouü", "ǎěǐǒǔǚ"],
  ["aeiouü", "àèìòùǜ"],
];
MARKS.forEach(([, chars], i) => {
  for (const ch of chars) {
    TONE_OF[ch] = (i + 1) as 1 | 2 | 3 | 4;
    TONE_OF[ch.toUpperCase()] = (i + 1) as 1 | 2 | 3 | 4;
  }
});

// One syllable: optional initial, vowels, optional final n / ng / r (only when not starting the next syllable).
const V = "aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ";
const SYLLABLE = new RegExp(
  `((?:zh|ch|sh|[bpmfdtnlgkhjqxrzcswy])?[${V}]+(?:ng(?![${V}])|n(?![${V}])|r(?![${V}]))?)`,
  "gi"
);

export function toneOf(syllable: string): number {
  for (const ch of syllable) if (TONE_OF[ch]) return TONE_OF[ch];
  return 5;
}

export function Pinyin({
  text,
  className = "",
  reportable = true,
  reportText,
}: {
  text: string;
  className?: string;
  reportable?: boolean;
  reportText?: string;
}) {
  // split() with a capture group keeps the syllables at the odd positions.
  const pieces = text.split(SYLLABLE);
  return (
    <span className={`align-middle font-bold text-[1.08em] ${className}`}>
      <span>
        {pieces.map((p, i) => {
          const tone = i % 2 === 1 ? toneOf(p) : 5;
          if (i % 2 === 0) return <span key={i}>{p}</span>;
          const colorVar = ["--tone-first", "--tone-second", "--tone-third", "--tone-fourth"][tone - 1] ?? "--tone-neutral";
          return <span key={i} className="pinyin-tone" style={{ color: `var(${colorVar})` }}>{p}</span>;
        })}
      </span>
      {reportable && text.trim() ? <ReportMistake exactText={reportText ?? text} /> : null}
    </span>
  );
}
```

### `components/ReportMistake.tsx`

```tsx
"use client";

import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { useId, useState, useTransition, type KeyboardEvent, type MouseEvent } from "react";
import { submitMistakeReport } from "@/app/actions/mistake-reports";
import { Pinyin } from "@/components/Pinyin";
import { ToneTextInput } from "@/components/ToneTextInput";

const REPORT_LABEL = "Bàogào cuòwù";

export function ReportMistake({ exactText }: { exactText: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [reported, setReported] = useState(false);
  const [text, setText] = useState(exactText.slice(0, 1000));
  const [note, setNote] = useState("");
  const [error, setError] = useState<{ py: string; en: string } | null>(null);
  const [pending, start] = useTransition();
  const fieldId = useId();

  function showForm(event: MouseEvent<HTMLSpanElement>) {
    event.preventDefault();
    event.stopPropagation();
    setText(exactText.slice(0, 1000));
    setError(null);
    setOpen(true);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLSpanElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      setText(exactText.slice(0, 1000));
      setError(null);
      setOpen(true);
    }
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    start(async () => {
      const result = await submitMistakeReport({ exactText: text, page: pathname || "/", note });
      if (result.ok) {
        setOpen(false);
        setReported(true);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <>
      <span
        role="button"
        tabIndex={0}
        aria-label={REPORT_LABEL}
        title={REPORT_LABEL}
        onClick={showForm}
        onKeyDown={handleKeyDown}
        className="pt-report-control inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-stone-400 bg-[var(--pt-button)] text-stone-700 hover:bg-[var(--pt-button-hover)] hover:border-teal-800 focus-visible:outline focus-visible:outline-3 focus-visible:outline-blue-600"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 14V2m1 1h8l-2 2 2 2H4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {reported && (
        <span role="status" className="mt-1 flex flex-col text-xs text-emerald-800">
          <span><Pinyin text="xièxie nǐ de fǎnkuì." reportable={false} /></span>
          <span>Thank you for helping us improve.</span>
        </span>
      )}
      {open && createPortal(
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-3 sm:items-center">
          <section role="dialog" aria-modal="true" aria-labelledby="mistake-report-title" className="max-h-[90dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <h2 id="mistake-report-title" className="text-lg font-semibold">
                <span className="block"><Pinyin text="bàogào cuòwù" reportable={false} /></span>
                <span className="text-sm font-normal text-stone-600">Report a mistake</span>
              </h2>
              <button type="button" aria-label="Close report form" onClick={() => setOpen(false)} className="min-h-11 min-w-11 rounded-full border border-stone-300 text-xl">×</button>
            </div>
            <form onSubmit={submit} className="space-y-3">
              <div className="space-y-1">
                <label htmlFor={`${fieldId}-text`} className="block text-sm font-medium"><Pinyin text="nǎ yí duàn wénzì yǒu cuò?" reportable={false} /> <span className="font-normal text-stone-600">Which text was wrong?</span></label>
                <ToneTextInput
                  as="textarea"
                  value={text}
                  onChange={setText}
                  defaultOpen={false}
                  inputProps={{ id: `${fieldId}-text`, required: true, maxLength: 1000, rows: 3, className: "w-full rounded-xl border border-stone-300 p-3" }}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={`${fieldId}-note`} className="block text-sm font-medium"><Pinyin text="qǐng jiǎnduǎn shuōmíng wèntí." reportable={false} /> <span className="font-normal text-stone-600">What is wrong, or what should it say?</span></label>
                <ToneTextInput
                  as="textarea"
                  value={note}
                  onChange={setNote}
                  defaultOpen={false}
                  inputProps={{ id: `${fieldId}-note`, required: true, minLength: 3, maxLength: 500, rows: 3, className: "w-full rounded-xl border border-stone-300 p-3" }}
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-red-800">
                  <span className="block"><Pinyin text={error.py} reportable={false} /></span>
                  <span>{error.en}</span>
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" disabled={pending} onClick={() => setOpen(false)} className="min-h-12 rounded-xl border border-stone-300">
                  <span className="block text-sm"><Pinyin text="qǔxiāo" reportable={false} /></span><span className="text-xs">Cancel</span>
                </button>
                <button type="submit" disabled={pending} className="min-h-12 rounded-xl bg-teal-700 text-white disabled:opacity-60">
                  <span className="block text-sm"><Pinyin text={pending ? "zhèngzài fāsòng" : "fāsòng"} reportable={false} /></span>
                  <span className="text-xs">{pending ? "Sending…" : "Send"}</span>
                </button>
              </div>
            </form>
          </section>
        </div>,
        document.body
      )}
    </>
  );
}
```

### `components/Navigation.tsx`

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bi } from "@/components/Bi";
import { T } from "@/lib/ui-text";

const TABS = [
  { href: "/dashboard", label: T.home, icon: "🏠", match: ["/dashboard"] },
  { href: "/learn", label: T.learn, icon: "📚", match: ["/learn", "/review", "/phrases"] },
  { href: "/mei", label: T.mei, icon: "💬", match: ["/mei"] },
  { href: "/community", label: T.community, icon: "👥", match: ["/community"] },
  { href: "/history", label: T.history, icon: "🕘", match: ["/history"] },
  { href: "/me", label: T.me, icon: "🙂", match: ["/me"] },
];

// Bottom tab bar on phones, left sidebar on desktop.
export default function Navigation({ pendingInvitationCount }: { pendingInvitationCount: number }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="pt-sidebar fixed inset-x-0 bottom-0 z-20 flex border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-56 md:flex-col md:gap-1 md:border-r md:border-t-0 md:p-3"
    >
      <span className="pt-brand hidden px-3 py-4 text-xl font-bold text-teal-700 md:block">Pinyin Talk</span>
      {TABS.map((t) => {
        const active = t.match.some((m) => pathname.startsWith(m));
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`pt-nav-link relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-sm md:min-h-12 md:flex-none md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:text-base ${
              active ? "pt-nav-link-active text-teal-700 md:bg-teal-50" : "text-stone-500"
            }`}
          >
            <span className="text-xl" aria-hidden>{t.icon}</span>
            <Bi label={t.label} className="md:items-start md:text-left" />
            {t.href === "/community" && pendingInvitationCount > 0 && (
              <span className="absolute right-2 top-1 rounded-full bg-teal-600 px-2 py-0.5 text-xs text-white md:right-3 md:top-1/2 md:-translate-y-1/2" aria-label={`${pendingInvitationCount} pending invitations`}>
                {pendingInvitationCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
```

### `components/ThemeToggle.tsx`

```tsx
"use client";

import { useLayoutEffect, useState } from "react";
import { Bi } from "@/components/Bi";
import { PROFILE } from "@/lib/ui-text";

const STORAGE_KEY = "pinyin-talk-theme";

function systemTheme(): "light" | "dark" {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useLayoutEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      console.error("[theme] saved preference could not be read:", error);
    }
    const next = saved === "light" || saved === "dark" ? saved : systemTheme();
    applyTheme(next);
    setTheme(next);

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    function followSystemPreference(event: MediaQueryListEvent) {
      let preference: string | null = null;
      try {
        preference = localStorage.getItem(STORAGE_KEY);
      } catch (error) {
        console.error("[theme] saved preference could not be read:", error);
      }
      if (preference === "light" || preference === "dark") return;
      const system = event.matches ? "dark" : "light";
      applyTheme(system);
      setTheme(system);
    }
    media.addEventListener("change", followSystemPreference);
    return () => media.removeEventListener("change", followSystemPreference);
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch (error) {
      console.error("[theme] preference could not be saved:", error);
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-label={`${PROFILE.darkMode.py} — ${PROFILE.darkMode.en}`}
      aria-checked={theme === "dark"}
      onClick={toggleTheme}
      className="flex min-h-11 items-center justify-center gap-2 px-3"
    >
      <Bi label={PROFILE.darkMode} reportable={false} />
      <span className="flex shrink-0 items-center gap-2" aria-hidden="true">
        <span className="min-w-8 text-right text-xs font-bold">{theme === "dark" ? "ON" : "OFF"}</span>
        <span className="pt-switch-track" data-state={theme === "dark" ? "on" : "off"}>
          <span className="pt-switch-thumb" />
        </span>
      </span>
    </button>
  );
}
```

### `components/ToneLegend.tsx`

```tsx
import { Pinyin } from "@/components/Pinyin";
import { TONE_EXAMPLES } from "@/lib/tone-colors";

export function ToneLegend() {
  return (
    <details className="relative z-30">
      <summary
        aria-label="Pinyin tone colour help"
        title="Pinyin tone colour help"
        className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full border border-stone-300 bg-white text-lg font-semibold text-stone-700 shadow-sm"
      >
        <span aria-hidden>?</span>
      </summary>
      <div className="absolute right-0 top-12 w-56 rounded-xl border border-stone-200 bg-white p-3 shadow-lg">
        <p className="mb-2 text-sm font-semibold text-stone-800">Pinyin tone colours</p>
        <ul className="space-y-1.5">
          {TONE_EXAMPLES.map((example) => (
            <li key={example.tone} className="flex items-center justify-between gap-3 text-sm">
              <Pinyin text={example.pinyin} />
              <span className="text-right text-stone-600">{example.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
```

### `components/PwaInstallButton.tsx`

```tsx
"use client";

import { useEffect, useState } from "react";
import { Bi } from "@/components/Bi";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; }>; 
};

function canOfferInstall() {
  if (typeof window === "undefined") return false;
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & { standalone's: boolean }).standalone);
  return !isStandalone && (isIOS || "beforeinstallprompt" in window);
}

export function PwaInstallButton() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [canInstall, setCanInstall] = useState(canOfferInstall);
  const [showIosInstructions, setShowIosInstructions] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => undefined);

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
      setCanInstall(true);
    };

    const handleAppInstalled = () => setCanInstall(false);

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  if (!canInstall) return null;

  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  async function handleInstall() {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
      setCanInstall(false);
      return;
    }

    if (isIOS) {
      setShowIosInstructions(true);
      return;
    }

    setCanInstall(false);
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={handleInstall}
        className="rounded-full bg-teal-700 px-4 py-2 text-sm font-medium text-white shadow-sm"
      >
        <Bi label={{ py: "ānzhuāng", en: "Install app" }} />
      </button>
      {showIosInstructions && (
        <div className="max-w-xs rounded-xl bg-white p-3 text-xs text-stone-700 shadow-sm">
          <Bi label={{ py: "shǐyòng fēnxiǎng, ránhòu xuǎnzé jiā dào zhǔyèmiàn", en: "Use Share, then Add to Home Screen" }} align="start" />
        </div>
      )}
    </div>
  );
}
```

### `components/SiteFooter.tsx`

```tsx
import Link from "next/link";
import { Bi } from "@/components/Bi";

export function SiteFooter() {
  return (
    <footer className="pt-site-footer border-t border-stone-200 bg-white/80">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-4 text-center text-sm text-stone-600">
        <Link href="/about" className="min-h-10 rounded-md px-2 py-1 hover:text-teal-700">
          <Bi label={{ py: "guànyú wǒmen", en: "About" }} />
        </Link>
        <Link href="/legal/privacy" className="min-h-10 rounded-md px-2 py-1 hover:text-teal-700">
          <Bi label={{ py: "yǐn sī zhèngcè", en: "Privacy policy" }} />
        </Link>
        <Link href="/legal/terms" className="min-h-10 rounded-md px-2 py-1 hover:text-teal-700">
          <Bi label={{ py: "fúwù tiákuǎn", en: "Terms of use" }} />
        </Link>
        <Link href="/legal/community-rules" className="min-h-10 rounded-md px-2 py-1 hover:text-teal-700">
          <Bi label={{ py: "shèqū guīzé", en: "Community rules" }} />
        </Link>
        <Link href="/legal/cookies" className="min-h-10 rounded-md px-2 py-1 hover:text-teal-700">
          <Bi label={{ py: "qiǎokè biànzhǐ", en: "Cookie notice" }} />
        </Link>
      </div>
      <p className="pb-4 text-center text-xs text-stone-500">
        <Bi label={{ py: "shì gǎi yìng, yào shǒu xíng lǜshī shāngchá", en: "Draft pages for lawyer review before real users" }} />
      </p>
    </footer>
  );
}
```

### `app/actions/community-feedback.ts`

```typescript
"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

type ActionResult = { ok: true } | { ok: false; error: string };

const feedbackSchema = z.object({
  questionId: z.string().min(1).max(60),
  rating: z.enum(["sounds_native", "almost_there", "needs_practice"]),
  comment: z.string().trim().max(300),
});

export async function submitCommunityVoiceFeedbackAction(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = feedbackSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Choose a feedback rating and keep any comment under 300 characters." };

  const question = await prisma.communityQuestion.findUnique({
    where: { id: parsed.data.questionId },
    select: { id: true, userId: true, voiceNoteUrl: true, groupId: true },
  });
  if (!question?.voiceNoteUrl) return { ok: false, error: "This recording is no longer available for feedback." };
  if (question.userId === userId) return { ok: false, error: "You cannot give feedback on your own recording." };
  if (question.groupId) {
    const membership = await prisma.communityGroupMember.findUnique({
      where: { groupId_userId: { groupId: question.groupId, userId } },
      select: { id: true },
    });
    if (!membership) return { ok: false, error: "Join this group before giving feedback." };
  }

  try {
    await prisma.communityVoiceFeedback.create({
      data: {
        questionId: question.id,
        userId,
        rating: parsed.data.rating,
        comment: parsed.data.comment || null,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: "You have already given feedback on this recording." };
    }
    console.error("[community-feedback] could not save feedback:", error);
    return { ok: false, error: "Feedback could not be saved. Please try again." };
  }
  revalidatePath("/community");
  if (question.groupId) revalidatePath(`/community/groups/${question.groupId}`);
  return { ok: true };
}

export async function reportCommunityQuestionAction(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = z.object({
    questionId: z.string().min(1).max(60),
    note: z.string().trim().max(500),
  }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Keep the report note under 500 characters." };

  const question = await prisma.communityQuestion.findUnique({
    where: { id: parsed.data.questionId },
    select: { id: true, userId: true, groupId: true },
  });
  if (!question || question.userId === userId) return { ok: false, error: "This post cannot be reported." };
  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);

  try {
    await prisma.$transaction(async (tx) => {
      const count = await tx.communityContentReport.count({
        where: { reporterId: userId, createdAt: { gte: todayStart } },
      });
      if (count >= 10) throw new Error("daily-limit");
      await tx.communityContentReport.create({
        data: {
          questionId: question.id,
          reporterId: userId,
          note: parsed.data.note || null,
        },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (error instanceof Error && error.message === "daily-limit") {
      return { ok: false, error: "You’ve reached today’s limit of 10 reports." };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: "You have already reported this post." };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      return { ok: false, error: "Your report could not be reserved. Please try again." };
    }
    console.error("[community-report] could not save report:", error);
    return { ok: false, error: "Your report could not be saved. Please try again." };
  }
  revalidatePath("/admin/community-reports");
  return { ok: true };
}

export async function reviewCommunityReportAction(
  reportId: string,
  status: "fixed" | "rejected",
): Promise<ActionResult> {
  const userId = await requireUserId();
  const { isMistakeReportAdmin } = await import("@/lib/admin");
  if (!(await isMistakeReportAdmin(userId))) return { ok: false, error: "You are not allowed to review reports." };
  const parsed = z.object({
    reportId: z.string().min(1).max(60),
    status: z.enum(["fixed", "rejected"]),
  }).safeParse({ reportId, status });
  if (!parsed.success) return { ok: false, error: "This report could not be reviewed." };
  const result = await prisma.communityContentReport.updateMany({
    where: { id: parsed.data.reportId, status: "open" },
    data: { status: parsed.data.status },
  });
  if (!result.count) return { ok: false, error: "This report was already reviewed." };
  revalidatePath("/admin/community-reports");
  return { ok: true };
}
```

### `app/actions/mistake-reports.ts`

```typescript
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isMistakeReportAdmin } from "@/lib/admin";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

const reportSchema = z.object({
  exactText: z.string().trim().min(1).max(1000),
  page: z.string().trim().min(1).max(300).refine((value) => value.startsWith("/") && !value.startsWith("//")),
  note: z.string().trim().min(3).max(500),
});

export type MistakeReportResult =
  | { ok: true }
  | { ok: false; error: { py: string; en: string } };

const todayStart = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

export async function submitMistakeReport(input: unknown): Promise<MistakeReportResult> {
  const userId = await requireUserId();
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: { py: "qǐng jiǎnchá nǐ de bàogào.", en: "Please check your report and try again." } };
  }

  try {
    const created = await prisma.$transaction(async (tx) => {
      const count = await tx.mistakeReport.count({
        where: { userId, createdAt: { gte: todayStart() } },
      });
      if (count >= 10) return false;

      await tx.mistakeReport.create({
        data: { userId, exactText: parsed.data.exactText, page: parsed.data.page, note: parsed.data.note },
      });
      return true;
    }, { isolationLevel: "Serializable" });

    if (!created) {
      return { ok: false, error: { py: "nǐ jīntiān yǐjīng fā le shí tiáo bàogào.", en: "You’ve reached today’s limit of 10 reports." } };
    }

    revalidatePath("/admin/reports");
    return { ok: true };
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2034") {
      return { ok: false, error: { py: "nǐ jīntiān yǐjīng fā le shí tiáo bàogào.", en: "You’ve reached today’s limit of 10 reports." } };
    }
    console.error("[mistake-report] could not save report:", error);
    return { ok: false, error: { py: "bàogào wèi néng bǎocún.", en: "Your report could not be saved. Please try again." } };
  }
}

export async function updateMistakeReportStatus(
  reportId: string,
  status: "fixed" | "rejected"
): Promise<MistakeReportResult> {
  const userId = await requireUserId();
  if (!(await isMistakeReportAdmin(userId))) {
    return { ok: false, error: { py: "wúquán cāozuò.", en: "You are not allowed to do that." } };
  }

  const parsed = z.object({
    reportId: z.string().min(1).max(60),
    status: z.enum(["fixed", "rejected"]),
  }).safeParse({ reportId, status });
  if (!parsed.success) {
    return { ok: false, error: { py: "wúxiào de bàogào.", en: "Invalid report." } };
  }

  const result = await prisma.mistakeReport.updateMany({
    where: { id: parsed.data.reportId, status: "open" },
    data: { status: parsed.data.status },
  });
  if (result.count === 0) {
    return { ok: false, error: { py: "bàogào yǐjīng gēngxīn huò wèi zhǎodào.", en: "Report was already updated or not found." } };
  }

  revalidatePath("/admin/reports");
  return { ok: true };
}
```

### `app/api/community/audio/[kind]/[id]/route.ts`

```typescript
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { communityAudioPath } from "@/lib/community-audio";
import prisma from "@/lib/prisma";
import { readAudio } from "@/lib/storage";

const paramsSchema = z.object({ kind: z.enum(["question", "response"]), id: z.string().min(1) });

export async function GET(request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const parsed = paramsSchema.safeParse(await params);
  if (!parsed.success) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const { kind, id } = parsed.data;

  let storedPath: string | null | undefined;
  let groupId: string | null | undefined;
  if (kind === "question") {
    const question = await prisma.communityQuestion.findUnique({ where: { id }, select: { voiceNoteUrl: true, groupId: true } });
    storedPath = question?.voiceNoteUrl;
    groupId = question?.groupId;
  } else {
    const response = await prisma.teacherResponse.findUnique({ where: { id }, select: { voiceNoteUrl: true, question: { select: { groupId: true } } } });
    storedPath = response?.voiceNoteUrl;
    groupId = response?.question.groupId;
  }
  if (!storedPath || storedPath !== communityAudioPath(kind, id)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  if (groupId) {
    const membership = await prisma.communityGroupMember.findUnique({
      where: { groupId_userId: { groupId, userId: session.user.id } },
      select: { id: true },
    });
    if (!membership) return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const data = await readAudio(communityAudioPath(kind, id));
  if (!data) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const headers = { "Content-Type": "audio/wav", "Accept-Ranges": "bytes", "Cache-Control": "private, max-age=3600" };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
    if (start > end || start >= data.length) return new Response(null, { status: 416, headers });
    return new Response(new Uint8Array(data.subarray(start, end + 1)), {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${data.length}`, "Content-Length": String(end - start + 1) },
    });
  }

  return new Response(new Uint8Array(data), { headers: { ...headers, "Content-Length": String(data.length) } });
}
```

### `lib/community-audio.ts`

```typescript
export const MAX_COMMUNITY_AUDIO_BYTES = 2 * 1024 * 1024;

export type CommunityAudioKind = "question" | "response";

export function communityAudioPath(kind: CommunityAudioKind, id: string) {
  const folder = kind === "question" ? "questions" : "responses";
  return `community/${folder}/${id}.wav`;
}

export async function validateCommunityWav(
  value: FormDataEntryValue | null
): Promise<{ ok: true; file: File | null } | { ok: false; error: string }> {
  if (value === null) return { ok: true, file: null };
  if (typeof value === "string") return { ok: false, error: "The voice note upload was not an audio file." };
  if (value.size === 0) return { ok: false, error: "The voice note recording is empty." };
  if (value.size > MAX_COMMUNITY_AUDIO_BYTES) return { ok: false, error: "Voice notes must be under 2 MB." };

  const header = new Uint8Array(await value.slice(0, 12).arrayBuffer());
  const riff = String.fromCharCode(...header.subarray(0, 4));
  const wave = String.fromCharCode(...header.subarray(8, 12));
  if (riff !== "RIFF" || wave !== "WAVE") {
    return { ok: false, error: "The recording is not a valid WAV file. Please record it again." };
  }

  return { ok: true, file: value };
}
```

### `lib/storage.ts`

```typescript
import "server-only";
import { del, get, put } from "@vercel/blob";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.join(process.cwd(), "storage", "audio");
const USE_BLOB_STORAGE = process.env.VERCEL === "1";
const AUDIO_TOKEN = process.env.AUDIO_READ_WRITE_TOKEN ?? process.env.AUDIO_BLOB_READ_WRITE_TOKEN;

function isMissingFile(error: unknown) {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

function resolveSafe(relPath: string) {
  const normalized = normalizeAudioPath(relPath);
  const full = path.resolve(ROOT, normalized);
  if (!full.startsWith(ROOT + path.sep)) throw new Error("Invalid storage path");
  return full;
}

function normalizeAudioPath(relPath: string) {
  const normalized = relPath.replaceAll("\\", "/");
  if (!normalized || normalized.startsWith("/") || normalized.includes("\0") || normalized.split("/").includes("..")) {
    throw new Error("Invalid storage path");
  }
  return normalized;
}

export async function saveAudio(relPath: string, data: Buffer): Promise<string> {
  if (USE_BLOB_STORAGE) {
    if (!AUDIO_TOKEN) throw new Error("AUDIO_READ_WRITE_TOKEN is not configured");
    const blob = await put(normalizeAudioPath(relPath), data, {
      access: "private",
      token: AUDIO_TOKEN,
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 31_536_000,
      contentType: "audio/wav",
    });
    return blob.pathname;
  }

  const full = resolveSafe(relPath);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, data);
  return relPath;
}

export async function readAudio(relPath: string): Promise<Buffer | null> {
  if (USE_BLOB_STORAGE) {
    if (!AUDIO_TOKEN) throw new Error("AUDIO_READ_WRITE_TOKEN is not configured");
    const blob = await get(normalizeAudioPath(relPath), { access: "private", token: AUDIO_TOKEN });
    if (!blob || blob.statusCode !== 200 || !blob.stream) return null;
    return Buffer.from(await new Response(blob.stream).arrayBuffer());
  }

  try {
    return await readFile(resolveSafe(relPath));
  } catch (error) {
    if (isMissingFile(error)) return null;
    throw error;
  }
}

export async function audioExists(relPath: string): Promise<boolean> {
  if (USE_BLOB_STORAGE) {
    if (!AUDIO_TOKEN) throw new Error("AUDIO_READ_WRITE_TOKEN is not configured");
    return (await get(normalizeAudioPath(relPath), { access: "private", token: AUDIO_TOKEN }))?.statusCode === 200;
  }

  try {
    return (await stat(resolveSafe(relPath))).isFile();
  } catch (error) {
    if (isMissingFile(error)) return false;
    throw error;
  }
}

export async function deleteAudio(relPath: string | null | undefined) {
  if (!relPath) return;
  if (USE_BLOB_STORAGE) {
    if (!AUDIO_TOKEN) throw new Error("AUDIO_READ_WRITE_TOKEN is not configured");
    await del(normalizeAudioPath(relPath), { token: AUDIO_TOKEN });
    return;
  }

  try {
    await rm(resolveSafe(relPath), { force: true });
  } catch (error) {
    if (!isMissingFile(error)) throw error;
  }
}
```

### `lib/session.ts`

```typescript
import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

// Returns the signed-in user's id or sends them to sign in.
export async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  return session.user.id;
}
```

### `lib/pinyin.ts`

```typescript
// Strips tone marks and punctuation so "bù", "bú" and "bu" all match "bu".
export function normalizePinyin(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Mei and users should never see Chinese characters in the UI.
export function stripHanzi(input: string): string {
  return input.replace(/[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/g, "").trim();
}

function toneOfPinyinWord(word: string): number | null {
  for (const mark of word.normalize("NFD")) {
    if (mark === "\u0304") return 1;
    if (mark === "\u0301") return 2;
    if (mark === "\u030c") return 3;
    if (mark === "\u0300") return 4;
  }
  return null;
}

function wordParts(token: string): { prefix: string; word: string; suffix: string } | null {
  const match = /^([^\p{L}]*)([\p{L}]+)([^\p{L}]*)$/u.exec(token);
  return match ? { prefix: match[1], word: match[2], suffix: match[3] } : null;
}

// Enforces bù -> bú before a marked fourth-tone syllable and bù before tones 1-3.
export function correctBuToneSandhi(pinyin: string): string {
  const tokens = pinyin.split(/(\s+)/);
  const tokenIndexes = tokens.flatMap((token, index) => (/\S/.test(token) ? [index] : []));

  for (let position = 0; position < tokenIndexes.length - 1; position++) {
    const index = tokenIndexes[position];
    const nextIndex = tokenIndexes[position + 1];
    const current = wordParts(tokens[index]);
    const next = wordParts(tokens[nextIndex]);
    if (!current || !next || current.suffix || next.prefix) continue;
    if (current.word.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase() !== "bu") continue;

    const nextTone = toneOfPinyinWord(next.word);
    if (nextTone !== 1 && nextTone !== 2 && nextTone !== 3 && nextTone !== 4) continue;

    const isUpper = current.word[0] === current.word[0].toUpperCase();
    const uIsUpper = current.word[1] === current.word[1].toUpperCase();
    const corrected = `${isUpper ? "B" : "b"}${uIsUpper ? (nextTone === 4 ? "Ú" : "Ù") : nextTone === 4 ? "ú" : "ù"}`;
    tokens[index] = `${current.prefix}${corrected}${current.suffix}`;
  }

  return tokens.join("");
}

const TONE_MARKS: Record<string, readonly [string, string, string, string]> = {
  a: ["ā", "á", "ǎ", "à"],
  e: ["ē", "é", "ě", "è"],
  i: ["ī", "í", "ǐ", "ì"],
  o: ["ō", "ó", "ǒ", "ò"],
  u: ["ū", "ú", "ǔ", "ù"],
  ü: ["ǖ", "ǘ", "ǚ", "ǜ"],
};

function markPinyinSyllable(syllable: string, tone: number): string {
  const lower = syllable.toLowerCase();
  const vowel = lower.includes("a") ? "a" : lower.includes("e") ? "e" : lower.includes("ou") ? "o" : [...lower].reverse().find((char) => char in TONE_MARKS);
  if (!vowel || tone < 1 || tone > 4) return syllable;
  const index = lower.lastIndexOf(vowel);
  const marked = TONE_MARKS[vowel][tone - 1];
  return `${syllable.slice(0, index)}${syllable[index] === syllable[index].toUpperCase() ? marked.toUpperCase() : marked}${syllable.slice(index + 1)}`;
}

export function toneNumbersToMarks(text: string): string {
  return text.replace(/([\p{L}üÜ]+)([1-5])(?=$|[\s,，.。!?！？;:])/gu, (match, syllable: string, toneText: string) => {
    const tone = Number(toneText);
    return tone === 5 ? syllable : markPinyinSyllable(syllable, tone);
  });
}

export function insertToneAtCursor(
  text: string,
  start: number,
  end: number,
  letter: string
): { text: string; cursor: number } {
  const left = text.slice(0, start);
  const right = text.slice(end);
  const initial = /[bpmfdtnlgkhjqxrzcswy]+$/i.exec(left)?.[0] ?? "";
  const beforeInitial = left.slice(0, left.length - initial.length);
  const previousSyllableHasTone = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]$/i.test(beforeInitial);
  const separator = initial && previousSyllableHasTone && !/\s$/.test(beforeInitial) ? " " : "";
  const addition = `${separator}${initial}${letter}`;
  const cursor = beforeInitial.length + addition.length;
  return { text: `${beforeInitial}${addition}${right}`, cursor };
}

export const HANZI_ONLY = /^[\u3400-\u9fff，。？！、\s]{1,80}$/;
```

### `lib/tone-colors.ts`

```typescript
export const TONE_COLORS = {
  first: "#2563eb",
  second: "#16a34a",
  third: "#9333ea",
  fourth: "#dc2626",
  neutral: "#6b7280",
} as const;

export const TONE_COLORS_LIGHT = {
  first: "#1d4ed8",
  second: "#166534",
  third: "#7e22ce",
  fourth: "#b91c1c",
  neutral: "#4b5563",
} as const;

export const TONE_COLORS_DARK = {
  first: "#60a5fa",
  second: "#4ade80",
  third: "#c084fc",
  fourth: "#f87171",
  neutral: "#9ca3af",
} as const;

export const TONE_EXAMPLES = [
  { tone: 1, name: "First tone", pinyin: "mā" },
  { tone: 2, name: "Second tone", pinyin: "má" },
  { tone: 3, name: "Third tone", pinyin: "mǎ" },
  { tone: 4, name: "Fourth tone", pinyin: "mà" },
  { tone: 5, name: "Neutral tone", pinyin: "ma" },
] as const;
```

### `lib/ui-text.ts`

```typescript
// Every visible label in the app: pinyin with tone marks (shown large) + English meaning (shown small).
// Never put Chinese characters in this file. Characters may exist only as hidden audio data.

export type Label = { py: string; en: string };
const L = (py: string, en: string): Label => ({ py, en });

export const T = {
  // Tabs
  home: L("Zhǔyè", "Home"),
  learn: L("Xuéxí", "Learn"),
  mei: L("Mei", "Talk"),
  community: L("Shèqū", "Community"),
  me: L("Wǒ", "Me"),

  // Actions
  add: L("Tiānjiā", "Add"),
  edit: L("Biānjí", "Edit"),
  delete: L("Shānchú", "Delete"),
  save: L("Bǎocún", "Save"),
  cancel: L("Qǔxiāo", "Cancel"),
  play: L("Bōfàng", "Play"),
  slow: L("Màn", "Slow"),
  normal: L("Zhèngcháng", "Normal"),
  speed: L("Sùdù", "Speed"),
  next: L("Xià yī gè", "Next"),
  done: L("Wánchéng", "Done"),
  send: L("Fāsòng", "Send"),
  post: L("Fābiǎo", "Post"),
  continue: L("Jìxù", "Continue"),
  skip: L("Xiān tiàoguò", "Skip for now"),
  tryAgain: L("Zài shì yī cì", "Try again"),
  hint: L("Tíshì", "Hint"),

  // Account
  signIn: L("Dēnglù", "Sign in"),
  signUp: L("Zhùcè", "Sign up"),
  signOut: L("Tuìchū", "Sign out"),
  email: L("Yóuxiāng", "Email"),
  password: L("Mìmǎ", "Password (8+ characters)"),
  passwordShort: L("Mìmǎ", "Password"),
  name: L("Míngzi", "Name"),
  welcomeBack: L("Huānyíng huílái", "Welcome back"),
  createAccount: L("Chuàngjiàn zhànghào", "Create your account"),
  creating: L("Zhèngzài chuàngjiàn…", "Creating account…"),
  signingIn: L("Zhèngzài dēnglù…", "Signing in…"),
  newHere: L("Dì yī cì lái?", "New here?"),
  haveAccount: L("Yǐjīng yǒu zhànghào?", "Already have an account?"),
  iHaveAccount: L("Wǒ yǒu zhànghào le", "I already have an account"),
  getStarted: L("Kāishǐ ba", "Get started"),
  acceptTerms: L("Wǒ yuēdéng liǎojiě bìng jiēshòu Pinyin Talk de fúwù tiákuǎn", "I agree to the terms and rules"),
  privacyPolicy: L("Yǐn sī zhèngcè", "Privacy policy"),
  terms: L("Fúwù tiákuǎn", "Terms of use"),
  communityRules: L("Shèqū guīzé", "Community rules"),
  cookieNotice: L("Qiǎokèbiànzhǐ", "Cookie notice"),
  legalDraft: L("Gǎi yìng yóu lǜshī shāngchá", "Draft for lawyer review"),
  tagline: L("Bǎ nǐ huì de Zhōngwén jì láo", "Keep the Mandarin you know"),
  tagline2: L("Tīng yī tīng, shuō yī shuō, hé Mei liáotiān", "Hear it, say it, chat with Mei"),

  // Home
  startReview: L("Kāishǐ fùxí", "Start review"),
  review: L("Fùxí", "Review"),
  myPhrases: L("Wǒ de duǎnyǔ", "My phrases"),
  emptyPhrases: L("Nǐ hái méiyǒu tiānjiā duǎnyǔ", "You haven't added any phrases yet"),
  tapAddFirst: L("Diǎn zhèlǐ tiānjiā dì yī gè", "Tap here to add your first one"),
  streak: L("Liánxù", "Streak"),

  // Phrases
  phraseInPinyin: L("Pīnyīn duǎnyǔ", "Phrase in pinyin"),
  meaning: L("Yìsi", "Meaning"),
  search: L("Sōusuǒ", "Search"),
  addPhrase: L("Tiānjiā duǎnyǔ", "Add a phrase"),
  quickAdd: L("Kuàisù tiānjiā", "Quick add"),
  noMatch: L("Méiyǒu zhǎodào", "No phrases match your search"),
  onboardingTitle: L("Nǐ yǐjīng huì shuō nǎxiē Zhōngwén duǎnyǔ?", "Which Chinese phrases do you already know?"),
  onboardingHelp: L("Yòng pīnyīn tiānjiā. Pinyin Talk bāng nǐ jìzhù tāmen.", "Add them in pinyin. Pinyin Talk helps you remember them."),

  // Review
  listenPick: L("Tīng yī tīng, xuǎn yìsi", "Listen, then pick the meaning"),
  correct: L("Zhèngquè!", "Correct!"),
  notQuite: L("Bú tài duì", "Not quite"),
  sessionDone: L("Liànxí wánchéng", "Session done"),
  practiseAgain: L("Zàicì liànxí", "Practise again"),
  nothingDue: L("Xiànzài méiyǒu yào fùxí de", "Nothing due right now"),
  comeBack: L("Děng yīhuìr zài lái. Nǐ de duǎnyǔ huì àn jìhuà huílái.", "Come back later. Your phrases return on schedule."),
  noPhrasesYet: L("Hái méiyǒu duǎnyǔ", "No phrases yet"),
  addPhrasesFirst: L("Xiān tiānjiā nǐ huì de duǎnyǔ", "Add the phrases you know first"),
  chatWithMei: L("Gēn Mei liáotiān", "Chat with Mei"),
  noVoice: L("Zhège shǒujī méiyǒu Zhōngwén yǔyīn", "No Mandarin voice on this device. Check your phone's text-to-speech settings."),

  // Mei
  messageMei: L("Gěi Mei fā xiāoxi", "Message Mei"),
  thinking: L("Mei zhèngzài xiǎng", "Mei is thinking"),
  speaking: L("Mei zhèngzài shuōhuà", "Mei is speaking"),
  newPhrase: L("Xīn duǎnyǔ", "New phrase"),
  addToPhrases: L("Tiānjiā dào wǒ de duǎnyǔ", "Add to my phrases"),
  added: L("Yǐ tiānjiā", "Added"),
  helpEnglish: L("Yīngwén bāngzhù", "Help in English"),
  chatIntro: L("Gēn Mei dǎ gè zhāohu ba. Kěyǐ yòng pīnyīn huò Yīngwén.", "Say hi to Mei. Write in pinyin or English."),
  howSayGoodbye: L("Zěnme shuō zàijiàn?", "How do I say goodbye?"),

  // Voice
  tapToTalk: L("Diǎn yīxià shuōhuà", "Tap to talk"),
  youSaid: L("Nǐ shuō", "You said"),
  meiSaid: L("Mei shuō", "Mei said"),
  replay: L("Zài tīng yī biàn", "Replay"),
  replayEnglish: L("Zài tīng Yīngwén", "Replay English"),
  talkToMei: L("Gēn Mei shuōhuà", "Talk to Mei"),
  micBlocked: L(
    "Màikèfēng bèi zǔzhǐ le",
    "Android (Chrome): tap the lock icon by the address, then Permissions, then allow Microphone. iPhone (Safari): Settings, Safari, Microphone, choose Ask or Allow, then reload."
  ),
  micFailed: L("Zhège shǒujī wúfǎ yòng màikèfēng", "Could not use the microphone on this device."),
  voiceFallback: L("Mei de yǔyīn bù kě yòng, xiànzài yòng shǒujī zìdài yǔyīn", "Mei's voice was not available, so your phone's built-in voice is used."),
  hearMei: L("Tīng Mei shuō", "Hear Mei"),
  testSayHello: L("Gēn Mei shuō nǐ hǎo", "Say nǐ hǎo to Mei"),
  testTitle: L("Cèshì Mei", "Test Mei"),
  testVoiceHelp: L("Diǎn yīxià, shuō nǐ hǎo, nǐ jiào shénme míngzi, huò nǐ hǎo ma, zài diǎn yīxià tíngzhǐ.", "Tap the mic, say nǐ hǎo, nǐ jiào shénme míngzi or nǐ hǎo ma, then tap again to stop."),

  // Community
  askQuestion: L("Wèn gè wèntí", "Ask a question"),
  noQuestions: L("Hái méiyǒu wèntí", "No questions yet"),
  beFirst: L("Lái wèn dì yī gè ba", "Be the first to ask"),
  teacherReply: L("Lǎoshī huídá", "Teacher reply"),
  waitingTeacher: L("Děngdài lǎoshī huídá", "Waiting for a teacher"),
  level: L("Shuǐpíng", "Level"),
  beginner: L("Chūjí", "Beginner"),
  tones: L("Shēngdiào", "Tones"),
  travel: L("Lǚxíng", "Travel"),

  // Learn hub / Me
  reviewHelp: L("Tīng duǎnyǔ, xuǎn yìsi", "Hear a phrase and pick its meaning"),
  phrasesHelp: L("Kàn, tīng, xiūgǎi nǐ de duǎnyǔ", "See, hear and edit your phrases"),
  settings: L("Shèzhì", "Settings"),
  englishAfter: L("Zhōngwén hòu shuō Yīngwén", "English after Chinese"),
  englishAfterHelp: L("Mei shuō wán Zhōngwén hòu, yòng Yīngwén jiěshì", "After speaking Mandarin, Mei explains in English"),
  on: L("Kāi", "On"),
  off: L("Guān", "Off"),
  account: L("Zhànghào", "Account"),

  // Errors and empty pages
  oops: L("Chū cuò le", "Something went wrong"),
  notFound: L("Zhǎo bù dào zhège yèmiàn", "Page not found"),
  goHome: L("Huí zhǔyè", "Go home"),

  // History and saved conversations
  history: L("Lìshǐ", "History"),
  newConversation: L("Xīn duìhuà", "New conversation"),
  continueConversation: L("Jìxù zhège duìhuà", "Continue this conversation"),
  deleteConversation: L("Shānchú duìhuà", "Delete conversation"),
  deleteMessage: L("Shānchú zhè tiáo", "Delete this message"),
  noConversations: L("Hái méiyǒu duìhuà", "No conversations yet"),
  startTalking: L("Gēn Mei shuō jǐ jù ba", "Say a few words to Mei"),
  you: L("Nǐ", "You"),
  chineseClip: L("Zhōngwén", "Chinese"),
  englishClip: L("Yīngwén", "English"),
  previewTitle: L("Xiān tīng yī tīng", "Listen before sending"),
  reRecord: L("Chóngxīn lùyīn", "Record again"),
  talkMode: L("Shuōhuà", "Talk"),
  typeMode: L("Dǎzì", "Type"),
  noRecording: L("Méiyǒu lùyīn", "No recording"),
  saveFailed: L("Zhè yī huí méi bǎocún chénggōng", "This turn could not be saved"),
  savedPlayback: L("Zhè shì bǎocún de lùyīn, bōfàng bú yòng huāqián", "Saved audio, replaying is free"),

  // Lessons and drills
  lessons: L("Kèchéng", "Lessons"),
  lessonsHelp: L("Àn zhǔtí xuéxí duǎnyǔ", "Learn phrases by theme"),
  drills: L("Tīnglì liànxí", "Listening drills"),
  drillsHelp: L("Tīng yī duàn huà, huídá wèntí", "Listen, then answer questions"),
  addAllPhrases: L("Dōu tiānjiā dào wǒ de duǎnyǔ", "Add all to my phrases"),
  vocabulary: L("Cíhuì", "Vocabulary"),
  objectives: L("Mùbiāo", "Goals"),
  relatedDrills: L("Xiāngguān tīnglì liànxí", "Related listening drills"),
  startListening: L("Kāishǐ tīng", "Start listening"),
  question: L("Wèntí", "Question"),
  submitAnswers: L("Tíjiāo dá'àn", "Submit answers"),
  transcript: L("Yuánwén", "Transcript"),
  noLessons: L("Hái méiyǒu kèchéng", "No lessons yet"),

  // Community: learners and messages
  people: L("Xuéxí huǒbàn", "Learners"),
  messages: L("Sīxìn", "Messages"),
  follow: L("Guānzhù", "Follow"),
  following: L("Yǐ guānzhù", "Following"),
  recentConnections: (count: number): Label => L(`Zuìjìn ${count} gè`, `${count} most recent`),
  message: L("Fā xiāoxi", "Message"),
  noPeople: L("Hái méiyǒu qítā xuéxízhě", "No other learners yet"),
  noMessages: L("Hái méiyǒu sīxìn", "No messages yet"),
  followFirst: L("Xiān guānzhù tā, zài fā xiāoxi", "Follow this learner first to send a message"),
  newBadge: L("Xīn", "New"),
  back: L("Fǎnhuí", "Back"),
} as const;

export const PROFILE = {
  profile: L("Gèrén zīliào", "Public profile"),
  about: L("Guānyú", "About"),
  posts: L("Tiězi", "Posts"),
  voice: L("Yǔyīn", "Voice"),
  learningGroups: L("Xuéxí xiǎozǔ", "Learning groups"),
  profileTabs: L("Gèrén zīliào", "Profile sections"),
  followers: L("Fěnsī", "Followers"),
  following: L("Yǐ guānzhù", "Following"),
  recentConnections: (count: number): Label => L(`Zuìjìn ${count} gè`, `${count} most recent`),
  memberSince: L("Jiārù shíjiān", "Member since"),
  level: L("Shuǐpíng", "Level"),
  learnedPhrases: L("Yǐ xué duǎnyǔ", "Learned phrases"),
  postDate: L("Fābiǎo shíjiān", "Posted"),
  replies: (count: number): Label => L(`${count} tiáo huífù`, `${count} ${count === 1 ? "reply" : "replies"}`),
  feedback: (count: number): Label => L(`${count} tiáo fǎnkuì`, `${count} ${count === 1 ? "rating" : "ratings"}`),
  ownedGroup: L("Jǔbàn", "Runs"),
  memberGroup: L("Cānjiā", "Member"),
  viewGroup: L("Kàn", "View group"),
  groupTeacher: L("Xiǎozǔ lǎoshī", "Group teacher"),
  teacherReplies: L("Lǎoshī huífù", "Teacher replies"),
  groupsRun: L("Jǔbàn de xiǎozǔ", "Groups run"),
  groupStats: (members: number, posts: number): Label =>
    L(`${members} gè chéngyuán · ${posts} tiězi`, `${members} ${members === 1 ? "member" : "members"} · ${posts} ${posts === 1 ? "post" : "posts"}`),
  reportPost: L("Bàogào tiězi", "Report post"),
  reportNote: L("Kě xuǎn: shuōmíng wèntí", "Optional: add a note"),
  sendReport: L("Fāsòng bàogào", "Send report"),
  reportSent: L("Bàogào yǐ fāsòng", "Report sent"),
  sending: L("Zhèngzài fāsòng", "Sending…"),
  noPosts: L("Zhèlǐ hái méiyǒu tiězi", "Nothing here yet"),
  noVoice: L("Zhèlǐ hái méiyǒu yǔyīn", "Nothing here yet"),
  noGroups: L("Zhèlǐ hái méiyǒu xiǎozǔ", "Nothing here yet"),
  otherLevel: L("Qítā", "Other"),
  playVoice: L("Bōfàng lùyīn", "Play recording"),
  profileNotFound: L("Zhǎo bú dào zhège gèrén zīliào", "Profile not found"),
  profileLoadError: L("Gèrén zīliào xiànzài wúfǎ jiāzài", "This profile could not be loaded"),
  backToCommunity: L("Fǎnhuí shèqū", "Back to community"),
  loading: L("Zhèngzài jiāzài gèrén zīliào", "Loading profile"),
  tryAgain: L("Zài shì yī cì", "Try again"),
  openChat: L("Dǎkāi liáotiān", "Open chat"),
  chatPrivately: L("Sīxiàng liáotiān", "Chat privately"),
  pauseVoice: L("Zàntíng lùyīn", "Pause recording"),
  duration: L("Shícháng", "Duration"),
  darkMode: L("Shēnsè mòshì", "Dark mode"),
} as const;

export const PROFILE_LEVELS: Record<string, Label> = {
  beginner: L("Chūjí", "Beginner"),
  intermediate: L("Zhōngjí", "Intermediate"),
  advanced: L("Gāojí", "Advanced"),
};

export const COMMUNITY_LEVEL_LABELS: Record<string, Label> = {
  beginner: L("Chūjí", "Beginner"),
  tones: L("Shēngdiào", "Tones"),
  travel: L("Lǚxíng", "Travel"),
};

export const COMMUNITY_ROLE_LABELS: Record<string, Label> = {
  beginner: L("Chūjí", "Beginner"),
  learner: L("Xuéxí zhě", "Learner"),
  advanced: L("Jìnjí", "Advanced"),
  teacher: L("Lǎoshī", "Teacher"),
  nativeSpeaker: L("Mǔyǔ zhě", "Native speaker"),
};

// Counts and names are built here so the pinyin and English stay together.
export const hello = (name: string): Label => L(`Nǐ hǎo, ${name}!`, `Hello, ${name}!`);
export const CONFIRM_DELETE_CONVERSATION =
  "Shānchú zhège duìhuà hé suǒyǒu lùyīn? (Delete this conversation and all its recordings?)";
export const CONFIRM_DELETE_MESSAGE = "Shānchú zhè tiáo xiāoxi hé lùyīn? (Delete this message and its recordings?)";
export const turnCount = (n: number): Label => L(`${n} tiáo xiāoxi`, `${n} ${n === 1 ? "message" : "messages"}`);
export const drillScore = (n: number, m: number): Label => L(`${n} / ${m} zhèngquè`, `${n} of ${m} correct`);
export const phrasesAdded = (n: number): Label => L(`Yǐ tiānjiā ${n} gè duǎnyǔ`, `${n} phrases added`);
export const followerCounts = (followers: number, following: number): Label =>
  L(`${followers} gè fěnsī · guānzhù ${following} gè rén`, `${followers} followers · following ${following}`);
export const dueToday = (n: number): Label => L(`Jīntiān yǒu ${n} gè duǎnyǔ yào fùxí`, `${n} ${n === 1 ? "phrase" : "phrases"} due today`);
export const messagesLeft = (n: number): Label => L(`Jīntiān hái yǒu ${n} tiáo xiāoxi`, `${n} messages left today`);
export const recording = (s: number): Label => L(`Zhèngzài lùyīn ${s} miǎo`, "Tap again to stop");
export const sessionScore = (right: number, best: number): Label =>
  L(`${right} gè zhèngquè · zuì cháng liánxù ${best}`, `${right} right · best streak ${best}`);
export const progress = (i: number, n: number, streak: number): Label =>
  L(`${i} / ${n} · liánxù ${streak}`, `${i} of ${n} · streak ${streak}`);

// Known error messages (English from the server) get a pinyin headline. Anything else uses "Chū cuò le".
const ERRORS: [RegExp, string][] = [
  [/invalid email or password/i, "Yóuxiāng huò mìmǎ bú duì"],
  [/already exists/i, "Zhège yóuxiāng yǐjīng zhùcè le"],
  [/at least 8/i, "Mìmǎ zhìshǎo yào 8 wèi"],
  [/at least 2/i, "Míngzi tài duǎn le"],
  [/invalid email address/i, "Yóuxiāng géshì bú duì"],
  [/already have this phrase/i, "Nǐ yǐjīng yǒu zhège duǎnyǔ le"],
  [/type the phrase in pinyin/i, "Qǐng shūrù pīnyīn duǎnyǔ"],
  [/not chinese characters/i, "Qǐng yòng pīnyīn, bú yào yòng hànzì"],
  [/add the meaning/i, "Qǐng tiānjiā yìsi"],
  [/used all of today/i, "Jīntiān de xiāoxi yòng wán le, míngtiān zài lái"],
  [/quota/i, "Édù yòng wán le, qǐng shāohòu zài shì"],
  [/network/i, "Wǎngluò yǒu wèntí, qǐng zài shì"],
  [/no clear speech|empty or could not|didn't catch/i, "Wǒ méi tīng qīngchǔ, qǐng zài shuō yī cì"],
  [/microphone/i, "Màikèfēng yǒu wèntí"],
  [/key/i, "Mìyào yǒu wèntí"],
  [/sign in/i, "Qǐng xiān dēnglù"],
  [/something went wrong/i, "Chū cuò le, qǐng zài shì yī cì"],
  [/invalid/i, "Shūrù bú duì"],
];

export function errorLabel(message: string): Label {
  const hit = ERRORS.find(([re]) => re.test(message));
  return L(hit ? hit[1] : T.oops.py, message);
}
```

### `profile-labels.md`

```markdown
# Pinyin Talk public profile — complete labels for Mandarin review

This is the single review list for all public-profile interface wording, including states, accessibility text and design-preview controls. Entries are proposed wording, not a claim of linguistic approval. Names, biographies, messages and post text written by users are user content, not interface labels. Numbers and dates below are examples; use actual values in the app. The final production implementation should add any further labels it needs to this same file for review.

## Core profile labels

| Pinyin | English |
| --- | --- |
| Guānzhù | Follow / Following (count) |
| Yǐ guānzhù | Following |
| Fěnsī | Followers |
| Tìzi | Posts |
| Yǔyīn | Voice |
| Xuéxí xiǎozǔ | Learning groups |
| Sīxiàng liáotiān | Chat privately |
| Xiāoxi | Message |
| Yǐ fāchū yāoqǐng | Invitation sent |
| Qǔxiāo yāoqǐng | Cancel invitation |
| Jiēshòu | Accept |
| Jùjué | Decline |
| Biānjí zīliào | Edit profile |
| Fēnxiǎng liànjiē | Share link |
| Lāhēi | Block |
| Jǔbào | Report |
| Jiěchú lāhēi | Unblock |
| Fǎnhuí | Back |
| Fǎnhuí shèqū | Back to community |
| Lǎoshī | Teacher |
| Mǔyǔ zhě | Native speaker |
| Chūjí | Beginner |
| Xuéxí zhě | Learner |
| Gāojí | Advanced |
| Jiārù shíjiān | Member since |
| Zài shì yī cì | Try again |
| Zhèlǐ hái méiyǒu | Nothing here yet |
| Guānyú | About |
| Huì shuō | Speaks |
| Yīngwén | English |
| Xuéxí zhōng | Learning |
| Zhōngwén | Mandarin |
| Jiàoshòu | Teaches |
| Liánxù xuéxí | Current streak |
| Yǐ xué duǎnyǔ | Phrases learned |
| Wàibù kèchéng | External lessons |
| Wánshàn zīliào | Complete your profile |
| Tiānjiā zhàopiàn | Add a picture |
| Tiānjiā pīnyīn míngzi | Add your pinyin name |
| Xiě jiǎnduǎn jièshào | Write a short bio |
| Yǐnsī shèzhì | Privacy settings |
| Yuèdú gèng duō | Read more |
| Shōuqǐ | Show less |
| Huífù hé xiǎozǔ | Replies and groups |
| Tīng qǐlái hěn zìrán | Sounds native |
| Chà yìdiǎn | Almost there |
| Xūyào liànxí | Needs practice |

## Profile messages and example values

| Pinyin | English |
| --- | --- |
| Guānzhù hòu kěyǐ liáotiān. | Follow to chat with this person. |
| Nǐ shōudào le yāoqǐng. | You received an invitation. |
| Sān yuè shí’èr rì hòu kě zài yāoqǐng. | You can invite again after 12 March. |
| Nǐ yǐ lāhēi cǐ rén. | You blocked this person. |
| Nǐ zhèngzài chákàn zìjǐ de gōngkāi zīliào. | You are viewing your public profile. |
| Sān yuè shí’èr rì hòu kě shēnqǐng gēnggǎi jíbié. | You can ask to change your level after 12 March. |
| Zhǎo bú dào zhège rén. | This person could not be found. |
| Chū cuò le, qǐng zài shì yī cì. | Something went wrong. Please try again. |
| Fùfèi zài Pinyin Talk zhīwài jìnxíng. | Payment happens outside Pinyin Talk. |
| Shēngdiào, lǚxíng Zhōngwén | Tones, travel Mandarin |
| Chūjí · Sān yuè shèdìng | Beginner · set in March |
| Èr líng èr sì nián | 2024 |
| Qī tiān | 7 days |
| Bā shí sì | 84 |
| Shí bā miǎo | 18 seconds |
| Èr shí sì wèi chéngyuán | 24 members |
| Liǎng tiān qián | 2 days ago |
| Yī zhōu qián | 1 week ago |
| Sān gè huífù | 3 replies |
| Liǎng gè huífù | 2 replies |
| Yì bǎi èr shí gè huífù, liǎng gè xiǎozǔ | 120 replies · 2 groups run |

## Accessible names

| Pinyin | English |
| --- | --- |
| Bōfàng yǔyīn | Play voice |
| Bōfàng míngzi | Play name |
| Tóuxiàng | Profile picture |
| Zīliào fēnlèi | Profile sections |
| Gèng duō cāozuò | More options |

## Design-preview controls only

These controls are for examining the prototype, not requested production features.

| Pinyin | English |
| --- | --- |
| Shèjì yùlǎn | Design preview controls |
| Shìjiǎo | View |
| Fǎngkè | Visitor |
| Zìjǐ | Owner |
| Móshì | Theme |
| Shēnsè mòshì | Dark mode |
| Qiǎnsè | Light |
| Yèmiàn zhuàngtài | Page state |
| Zhèngcháng | Normal |
| Jiāzài zhōng | Loading |
| Kōng | Empty |
| Wèi zhǎodào | Not found |
| Cuòwù | Error |
| Cháng zīliào | Long name and bio |
| Guānxì | Relationship |
| Wèi guānzhù | Not following |
| Yǐ fāchū | Invitation sent |
| Shōudào | Invitation received |
| Yǒu liáotiān | Chat exists |
| Yǐ jùjué | Declined |
| Yǐ lāhēi | Blocked |
| Shèjì shìyì | Design prototype |

Prototype-only text explaining that an action is not connected to live data is an English explanation for reviewers, not production wording. User-written examples such as the group name, invitation message, name, bio and post text are not labels. A Mandarin speaker should review all wording, including the supplied standard labels and the examples, before production.
```

### `app/layout.tsx`

```tsx
import type { Metadata, Viewport } from "next";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Pinyin Talk",
    template: "%s | Pinyin Talk",
  },
  description: "Learn Mandarin by voice with pinyin, tones, and a patient AI partner for spoken practice and memory review.",
  applicationName: "Pinyin Talk",
  manifest: "/manifest.webmanifest",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Pinyin Talk",
    description: "Learn Mandarin by voice with pinyin, tones, and a patient AI partner for spoken practice and memory review.",
    url: siteUrl,
    siteName: "Pinyin Talk",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pinyin Talk",
    description: "Learn Mandarin by voice with pinyin, tones, and a patient AI partner for spoken practice and memory review.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0f766e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem("pinyin-talk-theme");var t=s==="dark"||s==="light"?s:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t}catch(e){}})()`,
          }}
        />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
```

### `app/(app)/layout.tsx`

```tsx
import type { Metadata } from "next";
import Navigation from "@/components/Navigation";
import { PwaInstallButton } from "@/components/PwaInstallButton";
import { SiteFooter } from "@/components/SiteFooter";
import { ToneLegend } from "@/components/ToneLegend";
import { ThemeToggle } from "@/components/ThemeToggle";
import { requireUserId } from "@/lib/session";
import prisma from "@/lib/prisma";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const userId = await requireUserId();
  const pendingInvitationCount = await prisma.directMessageInvitation.count({
    where: { recipientId: userId, status: "pending" },
  });
  return (
    <div className="pt-app-shell min-h-dvh bg-stone-50">
      <Navigation pendingInvitationCount={pendingInvitationCount} />
      <main className="pt-main mx-auto w-full px-4 pb-28 pt-6 md:ml-56 md:w-auto md:max-w-none md:px-8 md:pb-10">
        <div className="pt-main-inner">
          <div className="pt-topbar mb-5 flex items-center justify-end gap-3">
            <ThemeToggle />
            <PwaInstallButton />
            <ToneLegend />
          </div>
          <div className="pt-page-content">{children}</div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
```

### `app/globals.css`

```css
@import "tailwindcss";

:root {
  color-scheme: light;
  --pt-page: #f1f2f5;
  --pt-panel: #e9ebf0;
  --pt-card: #f8f9fb;
  --pt-sidebar: #f8f9fb;
  --pt-line: #d7dbe3;
  --pt-button: #e5e7eb;
  --pt-button-hover: #d8dce3;
  --pt-button-border: #9ca3af;
  --pt-button-pressed: #ccd1d9;
  --pt-text: #111827;
  --pt-muted: #4b5563;
  --pt-accent: #0f766e;
  --pt-accent-border: #115e59;
  --pt-focus: #2563eb;
  --pt-switch-on: #0f766e;
  --pt-switch-off: #6b7280;
  --pt-switch-thumb: #ffffff;
  --tone-first: #1d4ed8;
  --tone-second: #166534;
  --tone-third: #7e22ce;
  --tone-fourth: #b91c1c;
  --tone-neutral: #4b5563;
}

:root[data-theme="dark"] {
  color-scheme: dark;
  --pt-page: #14161b;
  --pt-panel: #20232b;
  --pt-card: #1d2027;
  --pt-sidebar: #171a20;
  --pt-line: #343a44;
  --pt-button: #2a2e37;
  --pt-button-hover: #353b47;
  --pt-button-border: #6b7280;
  --pt-button-pressed: #3f4653;
  --pt-text: #e5e7eb;
  --pt-muted: #9ca3af;
  --pt-accent: #5eead4;
  --pt-accent-border: #99f6e4;
  --pt-focus: #93c5fd;
  --pt-switch-on: #14b8a6;
  --pt-switch-off: #6b7280;
  --pt-switch-thumb: #f9fafb;
  --tone-first: #60a5fa;
  --tone-second: #4ade80;
  --tone-third: #c084fc;
  --tone-fourth: #f87171;
  --tone-neutral: #9ca3af;
}

body {
  background: var(--pt-page);
  color: var(--pt-text);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: 17px;
  overflow-x: hidden;
}

button,
summary,
[role="tab"],
[role="button"],
nav a {
  min-height: 44px;
  cursor: pointer;
  border-radius: 0.75rem;
}

button[class],
summary[class],
[role="tab"][class],
[role="button"][class] {
  background: var(--pt-button) !important;
  border: 2px solid var(--pt-button-border) !important;
  color: var(--pt-text) !important;
  transition: background-color 120ms ease, border-color 120ms ease, transform 80ms ease;
}

button[class]:hover:not(:disabled),
summary[class]:hover,
[role="tab"][class]:hover,
[role="button"][class]:hover {
  background: var(--pt-button-hover) !important;
  border-color: var(--pt-accent-border) !important;
}

button[class]:active:not(:disabled),
summary[class]:active,
[role="tab"][class]:active,
[role="button"][class]:active {
  background: var(--pt-button-pressed) !important;
  border-color: var(--pt-accent-border) !important;
  transform: translateY(1px);
}

button:focus-visible,
summary:focus-visible,
[role="tab"]:focus-visible,
[role="button"]:focus-visible,
a:focus-visible,
nav a:focus-visible {
  outline: 3px solid var(--pt-focus);
  outline-offset: 3px;
}

button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

a,
button,
summary,
label,
[role="button"],
[role="tab"],
[role="link"],
.cursor-pointer {
  cursor: pointer;
}

button:disabled,
button[aria-disabled="true"],
[aria-disabled="true"] {
  cursor: not-allowed;
}

.pt-switch-track {
  display: flex;
  height: 1.75rem;
  width: 3.25rem;
  align-items: center;
  border: 2px solid var(--pt-switch-off);
  border-radius: 9999px;
  padding: 0.125rem;
  background-color: var(--pt-switch-off);
  transition: background-color 150ms ease, border-color 150ms ease;
}

.pt-switch-track[data-state="on"] {
  border-color: var(--pt-switch-on);
  background-color: var(--pt-switch-on);
}

.pt-switch-thumb {
  height: 1.25rem;
  width: 1.25rem;
  flex: none;
  border-radius: 9999px;
  background-color: var(--pt-switch-thumb);
  box-shadow: 0 1px 3px rgb(0 0 0 / 30%);
  transition: transform 150ms ease;
}

.pt-switch-track[data-state="on"] .pt-switch-thumb {
  transform: translateX(1.5rem);
}

.pt-report-control[role="button"] {
  min-width: 2.75rem;
  width: 2.75rem;
  height: 2.75rem;
  min-height: 2.75rem;
  padding: 0;
  border: 1px solid transparent !important;
  border-radius: 0.625rem;
  background: transparent !important;
  color: var(--pt-muted) !important;
  opacity: 0.8;
}

.pt-report-control[role="button"]:hover {
  border-color: var(--pt-line) !important;
  background: var(--pt-panel) !important;
  color: var(--pt-text) !important;
  opacity: 1;
}

.pt-report-control svg {
  width: 0.75rem;
  height: 0.75rem;
}

.bg-stone-50,
.bg-stone-100 {
  background-color: var(--pt-page) !important;
}

.bg-white,
.bg-stone-200 {
  background-color: var(--pt-card) !important;
}

.bg-teal-50,
.bg-amber-50,
.bg-red-50,
.bg-green-50,
.bg-blue-50,
.bg-violet-50,
.bg-emerald-50,
.bg-indigo-50,
.bg-sky-50 {
  background-color: var(--pt-panel) !important;
}

.bg-teal-100,
.bg-teal-200,
.bg-teal-300,
.bg-teal-400,
.bg-teal-500,
.bg-teal-600,
.bg-teal-700,
.bg-teal-800,
.bg-teal-900,
.bg-amber-100,
.bg-amber-200,
.bg-green-100,
.bg-green-200,
.bg-red-100,
.bg-red-200,
.bg-blue-100,
.bg-violet-100,
.bg-emerald-100,
.bg-indigo-100,
.bg-sky-100,
.bg-stone-300,
.bg-stone-400,
.bg-stone-700 {
  background-color: var(--pt-card) !important;
  border-color: var(--pt-button-border) !important;
}

.text-stone-300,
.text-stone-400,
.text-stone-500,
.text-stone-600,
.text-stone-700,
.text-stone-800,
.text-stone-900,
.text-teal-100,
.text-teal-200,
.text-teal-300,
.text-teal-400,
.text-teal-500,
.text-teal-600,
.text-teal-700,
.text-teal-800,
.text-teal-900,
.text-amber-700,
.text-amber-800,
.text-amber-900,
.text-red-600,
.text-red-700,
.text-red-800,
.text-green-600,
.text-green-700,
.text-green-800,
.text-emerald-700,
.text-emerald-800,
.text-emerald-900,
.text-indigo-900,
.text-sky-900,
.text-teal-950,
.text-amber-950,
.text-indigo-800,
.text-sky-800,
.text-emerald-950,
.text-blue-700,
.text-violet-700,
.text-white {
  color: var(--pt-text) !important;
}

:is(
  .border-stone-200,
  .border-stone-300,
  .border-stone-400,
  .border-teal-200,
  .border-teal-300,
  .border-amber-200,
  .border-red-200
) {
  border-color: var(--pt-button-border) !important;
}

input,
textarea,
select {
  background-color: var(--pt-card);
  color: var(--pt-text);
  border-color: var(--pt-button-border);
}

.pinyin-tone {
  color: var(--tone-neutral);
}

[data-theme="dark"] .pinyin-tone {
  text-shadow: 0 0 0.35em currentColor;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) {
    color-scheme: dark;
    --pt-page: #14161b;
    --pt-panel: #20232b;
    --pt-card: #1d2027;
    --pt-sidebar: #171a20;
    --pt-line: #343a44;
    --pt-button: #2a2e37;
    --pt-button-hover: #353b47;
    --pt-button-border: #6b7280;
    --pt-button-pressed: #3f4653;
    --pt-text: #e5e7eb;
    --pt-muted: #9ca3af;
    --pt-accent: #5eead4;
    --pt-accent-border: #99f6e4;
    --pt-focus: #93c5fd;
    --tone-first: #60a5fa;
    --tone-second: #4ade80;
    --tone-third: #c084fc;
    --tone-fourth: #f87171;
    --tone-neutral: #9ca3af;
  }
}

.pt-main {
  min-height: 100dvh;
}

.pt-main-inner {
  width: 100%;
  max-width: 74rem;
  margin-inline: auto;
}

.pt-page-content {
  width: 100%;
  max-width: 68rem;
  margin-inline: auto;
}

.pt-topbar {
  min-height: 3.25rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--pt-line);
}

.pt-page-title {
  display: flex;
  align-items: flex-start;
  margin: 0 0 1.25rem;
  font-size: clamp(1.5rem, 2vw, 2rem);
  line-height: 1.2;
}

.pt-dashboard-page,
.pt-learn-page,
.pt-catalog-page,
.pt-phrases-page,
.pt-history-page,
.pt-settings-page,
.pt-community-page {
  width: 100%;
}

.pt-dashboard-page,
.pt-review-page {
  max-width: 52rem;
  margin-inline: auto;
}

.pt-drill-page,
.pt-lesson-page,
.pt-history-detail {
  max-width: 60rem;
  margin-inline: auto;
}

.pt-dashboard-summary {
  min-height: 10rem;
  border: 1px solid var(--pt-line);
}

.pt-dashboard-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.pt-dashboard-actions > a {
  display: flex;
  min-height: 5rem;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  border: 1px solid var(--pt-line);
}

.pt-learn-page,
.pt-catalog-page {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: start;
  gap: 1rem;
}

.pt-learn-page > *,
.pt-catalog-page > * {
  margin-block-start: 0 !important;
}

.pt-learn-page > .pt-page-title,
.pt-catalog-page > .pt-page-title,
.pt-catalog-page > p {
  grid-column: 1 / -1;
}

.pt-learn-card,
.pt-catalog-card {
  min-height: 8rem;
  border: 1px solid var(--pt-line);
  transition: border-color 140ms ease, transform 140ms ease, box-shadow 140ms ease;
}

.pt-learn-card:hover,
.pt-catalog-card:hover {
  border-color: var(--pt-accent-border);
  box-shadow: 0 8px 24px rgb(15 23 42 / 8%);
  transform: translateY(-1px);
}

.pt-phrase-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: start;
  gap: 1rem;
}

.pt-phrase-grid > * {
  margin-block-start: 0 !important;
}

.pt-phrase-grid > .pt-phrase-search-area {
  grid-column: 1 / -1;
}

.pt-phrase-grid article {
  min-width: 0;
  border: 1px solid var(--pt-line);
}

.pt-history-page {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: start;
  gap: 1rem;
}

.pt-history-page > * {
  margin-block-start: 0 !important;
}

.pt-history-page > .pt-page-title,
.pt-history-page > p,
.pt-history-page > a:only-of-type {
  grid-column: 1 / -1;
}

.pt-history-card {
  min-width: 0;
  border: 1px solid var(--pt-line);
}

.pt-mei-page {
  width: 100%;
  max-width: 58rem;
  margin-inline: auto;
}

.pt-mei-page > div:first-child {
  border-bottom: 1px solid var(--pt-line);
  padding-bottom: 0.5rem;
}

.pt-mei-page > div:last-child {
  border-radius: 1rem;
}

.pt-community-page > .pt-community-links {
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.75rem;
}

.pt-community-links > a {
  min-height: 5rem;
  padding: 0.75rem;
  border: 1px solid var(--pt-line);
}

.pt-settings-page {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  align-content: start;
  align-items: start;
  gap: 1rem;
}

.pt-settings-page > * {
  margin-block-start: 0 !important;
}

.pt-settings-page > .pt-page-title,
.pt-settings-page > div:last-child,
.pt-settings-page > form {
  grid-column: 1 / -1;
}

.pt-settings-account,
.pt-settings-controls {
  border: 1px solid var(--pt-line);
  padding: 1.25rem;
}

.pt-settings-controls > h2 {
  margin-bottom: 0.75rem;
}

.pt-settings-page > div:last-child {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.pt-settings-page > div:last-child > a {
  flex: 1 1 14rem;
}

.pt-community-page article,
.pt-community-page form,
.pt-history-page article,
.pt-mei-page article {
  border: 1px solid var(--pt-line);
}

@media (min-width: 768px) {
  .pt-sidebar {
    width: 15rem !important;
    padding: 1.5rem 1rem !important;
    border-color: var(--pt-line) !important;
    background: var(--pt-sidebar) !important;
    box-shadow: 0 0 28px rgb(15 23 42 / 4%);
  }

  .pt-brand {
    margin-bottom: 0.75rem;
    padding: 0.75rem 0.875rem !important;
    border-bottom: 1px solid var(--pt-line);
    color: var(--pt-text) !important;
    font-size: 1.25rem !important;
    letter-spacing: -0.035em;
  }

  .pt-nav-link {
    flex: none !important;
    min-height: 3.25rem !important;
    justify-content: flex-start !important;
    gap: 0.75rem !important;
    border: 1px solid transparent !important;
    padding-inline: 0.875rem !important;
    color: var(--pt-muted) !important;
    transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
  }

  .pt-nav-link:hover,
  .pt-nav-link-active {
    border-color: var(--pt-line) !important;
    background: var(--pt-card) !important;
    color: var(--pt-text) !important;
  }

  .pt-nav-link-active {
    box-shadow: inset 3px 0 var(--pt-accent);
  }

  .pt-nav-link > span:first-child {
    width: 1.75rem;
    text-align: center;
    font-size: 1.1rem !important;
  }

  .pt-main {
    margin-left: 15rem !important;
    padding: 1.5rem 2rem 2.5rem !important;
  }
}

@media (max-width: 900px) {
  .pt-community-page > .pt-community-links {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .pt-topbar {
    gap: 0.25rem;
  }

  .pt-dashboard-actions {
    grid-template-columns: 1fr;
  }

  .pt-learn-page,
  .pt-catalog-page,
  .pt-phrase-grid,
  .pt-history-page,
  .pt-settings-page {
    grid-template-columns: minmax(0, 1fr);
  }

  .pt-learn-page > .pt-page-title,
  .pt-catalog-page > .pt-page-title,
  .pt-catalog-page > p,
  .pt-phrase-grid > .pt-phrase-search-area,
  .pt-history-page > .pt-page-title,
  .pt-history-page > p,
  .pt-history-page > a:only-of-type,
  .pt-settings-page > .pt-page-title,
  .pt-settings-page > div:last-child,
  .pt-settings-page > form {
    grid-column: 1;
  }

  .pt-community-page > .pt-community-links {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 380px) {
  .pt-topbar {
    gap: 0;
    flex-wrap: wrap;
  }

  .pt-community-page > .pt-community-links {
    grid-template-columns: 1fr;
  }
}

@media (min-width: 768px) {
  .pt-site-footer {
    margin-left: 15rem;
  }

  .pt-site-footer > div {
    max-width: 74rem;
  }
}
```
