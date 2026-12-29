import Link from "next/link";
import { AskQuestion } from "@/components/AskQuestion";
import { Bi } from "@/components/Bi";
import { CommunityPost } from "@/components/CommunityPost";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { ShowMoreButton } from "@/components/ShowMoreButton";
import { adminUserId } from "@/lib/admin";
import { isSwitchOn } from "@/lib/app-settings";
import { getBlockedIds } from "@/lib/community-access";
import { loadPosts } from "@/lib/community-posts";
import { LIMITS } from "@/lib/config";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { T, postCount } from "@/lib/ui-text";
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
  const [user, found, pendingInvites, learnersCanReply, adminId, blocked] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, nativeSpeaker: true },
    }),
    // One extra post is read, only to know if there are more.
    loadPosts(userId, { groupId: null }, show + 1),
    prisma.directMessageInvitation.count({
      where: { recipientId: userId, status: "pending" },
    }),
    isSwitchOn("learnersCanReply"),
    adminUserId(),
    getBlockedIds(userId),
  ]);
  const questions = found.slice(0, show);
  const hasMore = found.length > show && show < MOST;
  const blockedIds = new Set(blocked);

  const navLinks = [
    { href: "/community/teachers", label: { py: "Zhǎo lǎoshī", en: "Find a teacher" } },
    { href: "/community/people", label: T.people },
    { href: "/community/messages", label: T.messages },
    {
      href: "/community/inbox",
      label: { py: "Shōujiànxiāng", en: "Inbox" },
      badge: pendingInvites > 0 ? pendingInvites : 0,
    },
    {
      href: "/community/groups",
      label: { py: "Xuéxí xiǎozǔ", en: "Learning groups" },
    },
    {
      href: "/community/teacher-application",
      label: user?.role === "teacher" ? { py: "Wǒ de jiāoxué", en: "My teaching" } : { py: "Shēnqǐng jiāoxué", en: "Apply to teach" },
    },
  ];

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
      <nav className="pt-community-nav" aria-label="Community sections">
        <span className="pt-community-nav-current" aria-current="page">
          <Bi label={{ py: "Tǎolùn", en: "Discussion" }} />
        </span>
        {navLinks.map((link) => (
          <Link key={link.href} href={link.href}>
            <Bi label={link.label} />
            {link.badge ? (
              <span
                style={{
                  marginLeft: "0.375rem",
                  borderRadius: "8px",
                  background: "var(--green)",
                  color: "var(--bg)",
                  fontSize: "0.6875rem",
                  padding: "0.1rem 0.375rem",
                }}
                aria-label={`${link.badge} pending`}
              >
                {link.badge}
              </span>
            ) : null}
          </Link>
        ))}
      </nav>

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
            <div className="pt-community-description">
              <Bi
                label={{
                  py: "Xiě xià nǐ de wèntí, huòzhě lù yí duàn yǔyīn.",
                  en: "Write your question or add a short voice note.",
                }}
                className="pair--small"
              />
            </div>
            {/* AskQuestion handles pinyin input, voice note, the optional topic, and postQuestionAction */}
            <AskQuestion />
          </div>

          {/* Recent questions heading */}
          <div className="pt-community-recent">
            <h2>
              <Bi
                label={{ py: "Zuìjìn wèntí", en: "Recent questions" }}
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
            <Bi label={learnersCanReply ? { py: "Dàjiā dōu kěyǐ huífù", en: "Everybody can reply here, learners and teachers." } : { py: "Lǎoshī huì huídá nǐ de wèntí", en: "Teachers answer here. You can also reply to your own posts." }} reportable={false} />
          </div>

          {/* Post list */}
          {questions.length === 0 ? (
            <div className="pt-community-posts">
              <div className="pt-community-post">
                <Bi label={T.noQuestions} align="start" />
                <p style={{ marginTop: "0.5rem", color: "var(--muted)", fontSize: "0.875rem" }}>
                  <Bi label={T.beFirst} />
                </p>
              </div>
            </div>
          ) : (
            <div className="pt-community-posts">
              {questions.map((question) => (
                <CommunityPost
                  key={question.id}
                  question={question}
                  currentUserId={userId}
                  currentUserRole={user?.role}
                  learnersCanReply={learnersCanReply}
                  adminId={adminId}
                  blockedIds={blockedIds}
                />
              ))}
              {hasMore && <ShowMoreButton href={`/community?show=${show + STEP}`} />}
            </div>
          )}
        </div>

        {/* ── Aside (desktop only) ─────────────────────────────── */}
        <aside className="pt-community-aside" aria-label="Community tips">
          <div className="pt-community-tip">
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
            <p>
              Write the phrase you heard, then ask your question. Others
              can answer with pinyin and an example.
            </p>
          </div>
          <div className="pt-community-tip">
            <Bi
              label={{ py: "Shēngdiào tíxǐng", en: "Tone reminder" }}
            />
            <div className="pt-community-tone">
              <span className="one">mā 1</span>
              <span className="two">má 2</span>
              <span className="three">mǎ 3</span>
              <span className="four">mà 4</span>
            </div>
            <p>
              Colours support the tone marks. The marks and numbers work
              without colour too.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
