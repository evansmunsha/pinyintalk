import { Fragment } from "react";
import { Help } from "@/components/Help";
import { AskQuestion } from "@/components/AskQuestion";
import { ReportMistake } from "@/components/ReportMistake";
import { Bi } from "@/components/Bi";
import { ClosableCard } from "@/components/ClosableCard";
import { CommunityPost } from "@/components/CommunityPost";
import { WelcomeVideoCard } from "@/components/WelcomeVideo";
import { CommunityVideoCard } from "@/components/CommunityVideoCard";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { TabRow } from "@/components/TabRow";
import { ShowMoreButton } from "@/components/ShowMoreButton";
import { lockedIds } from "@/lib/age-lock";
import { adminUserId } from "@/lib/admin";
import { isSwitchOn } from "@/lib/app-settings";
import { getBlockedIds } from "@/lib/community-access";
import { loadPosts } from "@/lib/community-posts";
import { LIMITS } from "@/lib/config";
import prisma from "@/lib/prisma";
import { publicQuizIds } from "@/lib/quiz";
import { openCards } from "@/lib/seen-cards";
import { requireUserId } from "@/lib/session";
import { communityVideos, videoCards } from "@/lib/teaching-videos";
import { paidPlansOf } from "@/lib/subscriptions";
import { communityWelcomeVideos } from "@/lib/welcome-videos";
import { T, TEACHING_PROFILE, postCount } from "@/lib/ui-text";
import "./community.css";

const STEP = LIMITS.postsPerPage;
// The longest list this page builds, so one visit can never ask the database for everything.
const MOST = STEP * 33;

// The Community page: ask something, and read the newest posts.
// It starts with 30 posts. "Show more" adds 30 each time (?show=60, ?show=90).
export default async function CommunityPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const userId = await requireUserId();
  const asked = Number.parseInt(String((await searchParams).show ?? ""), 10) || STEP;
  const show = Math.min(MOST, Math.max(STEP, Math.ceil(asked / STEP) * STEP));
  const { shared, homeless } = await publicQuizIds();
  const [user, found, pendingInvites, learnersCanReply, adminId, blocked, newVideos, tips, welcome] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, nativeSpeaker: true },
    }),
    // One extra post is read, only to know if there are more.
    // Posts outside of groups, and the quizzes teachers show here. A quiz whose group is gone is not shown.
    loadPosts(userId, { OR: [{ groupId: null, ...(homeless.length ? { id: { notIn: homeless } } : {}) }, ...(shared.length ? [{ id: { in: shared } }] : [])] }, show + 1, { outsideGroup: true }),
    prisma.directMessageInvitation.count({
      where: { recipientId: userId, status: "pending", senderId: { notIn: await lockedIds() } },
    }),
    isSwitchOn("learnersCanReply"),
    adminUserId(),
    getBlockedIds(userId),
    communityVideos(userId, show),
    openCards(userId, ["community-new", "community-tones"]),
    communityWelcomeVideos(userId),
  ]);
  const questions = found.slice(0, show);
  const plans = await paidPlansOf(questions.map((question) => question.userId));
  const hasMore = found.length > show && show < MOST;
  const blockedIds = new Set(blocked);
  // Teaching videos sit between the posts, by time. Videos older than the last post on this page come with "Show more".
  const oldest = hasMore ? questions.at(-1)?.createdAt.getTime() ?? 0 : 0;
  const videos = newVideos.filter((video) => video.createdAt.getTime() >= oldest);
  const cards = await videoCards(videos);
  const likedVideos = videos.length ? await prisma.teachingVideoLike.findMany({ where: { userId, videoId: { in: videos.map((video) => video.id) } }, select: { videoId: true } }) : [];
  const liked = new Set(likedVideos.map((row) => row.videoId));
  const feed = [
    ...questions.map((question) => ({ kind: "post" as const, at: question.createdAt.getTime(), question })),
    ...videos.map((video, index) => ({ kind: "video" as const, at: video.createdAt.getTime(), video, card: cards[index] })),
  ].sort((a, b) => b.at - a.at);
  // Videos of the owner sit between the posts: the first after three posts, the next ones six posts apart.
  // On a short page the first one comes after the last post.
  const welcomeAfter = (index: number) => (index === Math.min(2, feed.length - 1) ? welcome[0] : index > 2 && (index - 2) % 6 === 0 ? welcome[(index - 2) / 6] : undefined);

  return (
    <section className="pt-community" aria-labelledby="community-title">

      {/* ── Header ──────────────────────────────────────────────── */}
      <header className="pt-community-header">
        <div>
          <div className="pt-community-heading">
            <h1 id="community-title">
              <Bi label={T.community} align="start" />
            </h1>
          </div>
          <div className="pt-community-intro">
            <Bi
              label={{
                py: "Wèn wèntí, tīng yì tīng, yìqǐ xuéxí",
                en: "Ask, listen, and learn together.",
              }}
            />
          </div>
        </div>
        {/* Role badge shown to signed-in learner */}
        {user && (
          <CommunityRoleBadge
            role={user.role}
            nativeSpeaker={user.nativeSpeaker}
          />
        )}
      </header>

      {/* ── Navigation tabs ─────────────────────────────────────── */}
      <TabRow label="Community sections" active="discussion" tabs={[
        { key: "discussion", label: { py: "Tǎolùn", en: "Discussion" }, href: "/community" },
        { key: "teachers", label: { py: "Zhǎo lǎoshī", en: "Find a teacher" }, href: "/community/teachers" },
        { key: "people", label: T.people, href: "/community/people" },
        { key: "messages", label: T.messages, href: "/community/messages" },
        { key: "inbox", label: { py: "Shōujiànxiāng", en: "Inbox" }, href: "/community/inbox", count: pendingInvites },
        { key: "groups", label: { py: "Xuéxí xiǎozǔ", en: "Learning groups" }, href: "/community/groups" },
        { key: "teaching", label: user?.role === "teacher" ? TEACHING_PROFILE : { py: "Shēnqǐng jiāoxué", en: "Apply to teach" }, href: "/me/settings/teaching" },
      ]} />

      {/* ── Main layout ─────────────────────────────────────────── */}
      <div className="pt-community-layout">

        {/* ── Main column ─────────────────────────────────────── */}
        <div className="pt-community-main">

          {/* Ask a question form */}
          <div className="pt-community-form">
            <div className="pt-community-form-heading">
              <h2>
                <Bi
                  label={{ py: "Tí yí gè wèntí", en: "Ask the community" }}
                  align="start"
                />
              </h2>
            </div>
            {/* AskQuestion handles pinyin input, the voice note and postQuestionAction */}
            <AskQuestion />
          </div>

          {/* Recent questions heading */}
          <div className="pt-community-recent">
            <h2>
              <Bi
                label={{ py: "Zuìjìn de tiězi hé shìpín", en: "Recent posts and videos" }}
              />
            </h2>
            <span>
              <Bi
                label={postCount(questions.length)}
                className="pair--small"
              />
            </span>
          </div>

          {/* Said once here, so it is not repeated on every post. Rules: lib/reply-permission.ts */}
          <div className="pt-community-description">
            <Bi label={learnersCanReply ? { py: "Dàjiā dōu kěyǐ huífù", en: "Everybody can reply here, learners and teachers." } : { py: "Lǎoshī huì huídá nǐ de wèntí", en: "Teachers answer here. You can also reply to your own posts." }} />
          </div>

          {/* Post list */}
          {feed.length === 0 ? (
            <div className="pt-community-posts">
              <div className="pt-community-post">
                <Bi label={T.noQuestions} align="start" />
                <Bi label={T.beFirst} />
              </div>
            </div>
          ) : (
            <div className="pt-community-posts">
              {feed.map((item, index) => {
                const owner = welcomeAfter(index);
                return (
              <Fragment key={item.kind === "post" ? item.question.id : item.video.id}>
              {item.kind === "post" ? (
                <CommunityPost
                  question={item.question}
                  currentUserId={userId}
                  currentUserRole={user?.role}
                  learnersCanReply={learnersCanReply}
                  adminId={adminId}
                  blockedIds={blockedIds}
                  plan={plans.get(item.question.userId)}
                />
              ) : (
                <CommunityVideoCard card={item.card} teacher={item.video.teacher} mine={item.video.teacher.id === userId} liked={liked.has(item.video.id)} />
              )}
              {owner && <WelcomeVideoCard video={owner} />}
              </Fragment>
                );
              })}
              {hasMore && <ShowMoreButton href={`/community?show=${show + STEP}`} />}
            </div>
          )}
        </div>

        {/* ── Tips. Each one can be closed for good ───────────────── */}
        {tips.size > 0 && <aside className="pt-community-aside" aria-label="Community tips">
          {tips.has("community-new") && <ClosableCard card="community-new" className="pt-community-tip" label="New here">
            <div className="pt-community-tip-heading">
              <Bi
                label={{ py: "Nǐ shì xīnlái de ma?", en: "New here?" }}
              />
            </div>
            <Bi
              label={{
                py: "Yòng pīnyīn huò Yīngyǔ tíwèn.",
                en: "Ask in pinyin or English.",
              }}
              className="pair--small"
            />
            <Help label={{ py: "Xiě nǐ tīngdào de duǎnyǔ, zài wèn", en: "Write the phrase you heard, then ask." }} />
          </ClosableCard>}
          {tips.has("community-tones") && <ClosableCard card="community-tones" className="pt-community-tip" label="Tone reminder">
            <Bi
              label={{ py: "Shēngdiào tíxǐng", en: "Tone reminder" }}
            />
            <div className="pt-community-tone">
              <span className="one">mā 1 <ReportMistake exactText="mā" /></span>
              <span className="two">má 2 <ReportMistake exactText="má" /></span>
              <span className="three">mǎ 3 <ReportMistake exactText="mǎ" /></span>
              <span className="four">mà 4 <ReportMistake exactText="mà" /></span>
            </div>
            <Help label={{ py: "Měi gè shēngdiào yǒu yí gè yánsè", en: "Every tone has its own colour." }} />
          </ClosableCard>}
        </aside>}
      </div>
    </section>
  );
}
