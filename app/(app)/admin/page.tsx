import Link from "next/link";
import { Activity, BookOpen, FileWarning, Globe, GraduationCap, Languages, Megaphone, MessageSquareHeart, Settings, ShieldAlert, UserRoundX, Users, Video } from "lucide-react";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { requireAdmin } from "@/lib/admin-log";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import "./admin.css";

// The admin's start page: what needs attention, a few numbers, and links to every tool.
export default async function AdminHomePage() {
  await requireAdmin();

  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000);
  const today = now.toISOString().slice(0, 10);
  const [
    pendingTeachers,
    openMistakeReports,
    openCommunityReports,
    openUserReports,
    teacherChanges,
    people,
    newPeople,
    activePeople,
    weekPosts,
    meiToday,
    voiceToday,
    newFeedback,
    nativeWaiting,
  ] = await Promise.all([
    prisma.teacherApplication.count({ where: { status: "pending" } }),
    prisma.mistakeReport.count({ where: { status: "open", targetType: "app_label" } }),
    prisma.communityContentReport.count({ where: { status: "open" } }),
    prisma.userReport.count({ where: { status: "open" } }),
    ifReady(() => prisma.teacherProfile.count({ where: { pendingCountry: { not: null } } }), 0),
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.user.count({ where: { OR: [{ conversations: { some: { updatedAt: { gte: weekAgo } } } }, { sessions: { some: { startedAt: { gte: weekAgo } } } }, { communityQuestions: { some: { createdAt: { gte: weekAgo } } } }] } }),
    prisma.communityQuestion.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.meiUsage.aggregate({ where: { day: today }, _sum: { count: true } }),
    prisma.geminiVoiceUsage.findUnique({ where: { day: today }, select: { count: true } }),
    ifReady(() => prisma.feedback.count({ where: { status: "new" } }), 0),
    ifReady(() => prisma.nativeSpeakerRequest.count({ where: { status: "waiting" } }), 0),
  ]);

  const cards = [
    {
      href: "/admin/teachers",
      icon: <GraduationCap size={22} aria-hidden="true" />,
      label: { py: "Lǎoshī shēnqǐng", en: "Teacher applications" },
      count: pendingTeachers + teacherChanges,
      countLabel: { py: "Děngdài shěnchá", en: "Pending" },
      urgent: pendingTeachers + teacherChanges > 0,
    },
    {
      href: "/admin/reports",
      icon: <FileWarning size={22} aria-hidden="true" />,
      label: { py: "Cuòwù bàogào", en: "Mistake reports" },
      count: openMistakeReports,
      countLabel: { py: "Wèi chǔlǐ", en: "Open" },
      urgent: openMistakeReports > 0,
    },
    {
      href: "/admin/community-reports",
      icon: <ShieldAlert size={22} aria-hidden="true" />,
      label: { py: "Shèqū bàogào", en: "Community post reports" },
      count: openCommunityReports,
      countLabel: { py: "Wèi chǔlǐ", en: "Open" },
      urgent: openCommunityReports > 0,
    },
    {
      href: "/admin/user-reports",
      icon: <UserRoundX size={22} aria-hidden="true" />,
      label: { py: "Yònghù bàogào", en: "User reports" },
      count: openUserReports,
      countLabel: { py: "Wèi chǔlǐ", en: "Open" },
      urgent: openUserReports > 0,
    },
    {
      href: "/admin/feedback",
      icon: <MessageSquareHeart size={22} aria-hidden="true" />,
      label: { py: "Fǎnkuì", en: "Feedback" },
      count: newFeedback,
      countLabel: { py: "Xīn de", en: "New" },
      urgent: newFeedback > 0,
    },
    {
      href: "/admin/native",
      icon: <Globe size={22} aria-hidden="true" />,
      label: { py: "Mǔyǔ zhě", en: "Native speaker badges" },
      count: nativeWaiting,
      countLabel: { py: "Děngdài shěnchá", en: "Pending" },
      urgent: nativeWaiting > 0,
    },
  ];

  const tools = [
    { href: "/admin/labels", icon: <Languages size={18} aria-hidden="true" />, label: { py: "Biāoqiān", en: "Labels" } },
    { href: "/admin/users", icon: <Users size={18} aria-hidden="true" />, label: { py: "Yònghù", en: "People" } },
    { href: "/admin/lessons", icon: <BookOpen size={18} aria-hidden="true" />, label: { py: "Kèchéng", en: "Lessons" } },
    { href: "/admin/announcement", icon: <Megaphone size={18} aria-hidden="true" />, label: { py: "Gōnggào", en: "Announcement" } },
    { href: "/admin/settings", icon: <Settings size={18} aria-hidden="true" />, label: { py: "Shèzhì", en: "Settings" } },
    { href: "/admin/videos", icon: <Video size={18} aria-hidden="true" />, label: { py: "Duōyú de shìpín", en: "Loose videos" } },
    { href: "/admin/log", icon: <Activity size={18} aria-hidden="true" />, label: { py: "Cāozuò jìlù", en: "Activity log" } },
  ];
  const stats = [
    ["People", people], ["New this week", newPeople], ["Active this week", activePeople],
    ["Posts this week", weekPosts], ["Mei messages today", meiToday._sum.count ?? 0], ["New voice clips today", voiceToday?.count ?? 0],
  ] as const;

  const totalUrgent = cards.filter((c) => c.urgent).length;

  return (
    <section className="admin-home" aria-labelledby="admin-title">

      <BackLink href="/me/settings" />
      {/* Heading */}
      <div className="teacher-heading">
        <h1 id="admin-title">
          <Bi label={{ py: "Guǎnlǐ zhōngxīn", en: "Admin" }} align="start" />
        </h1>
        <p>
          {totalUrgent === 0
            ? "Everything is clear."
            : `${totalUrgent} area${totalUrgent === 1 ? "" : "s"} need${totalUrgent === 1 ? "s" : ""} attention.`}
        </p>
      </div>

      {/* Count cards */}
      <div className="admin-home-grid">
        {cards.map((card) => (
          <Link
            key={card.href + card.label.en}
            href={card.href}
            className={`card admin-home-card${card.urgent ? " admin-home-card--urgent" : ""}`}
          >
            <div className="admin-home-card-icon">{card.icon}</div>
            <div className="admin-home-card-body">
              <span className="admin-home-count">{card.count}</span>
              <Bi label={card.countLabel} align="start" />
            </div>
            <div className="admin-home-card-label">
              <Bi label={card.label} align="start" />
            </div>
          </Link>
        ))}
      </div>

      <div className="admin-home-grid">
        {tools.map((tool) => (
          <Link key={tool.href} href={tool.href} className="button">{tool.icon}<Bi label={tool.label} reportable={false} /></Link>
        ))}
      </div>

      <dl className="card admin-stats">
        {stats.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
      </dl>
    </section>
  );
}
