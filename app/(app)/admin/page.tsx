import Link from "next/link";
import { Activity, AudioLines, BookOpen, Clapperboard, FileWarning, Globe, GraduationCap, HeartHandshake, Languages, ListChecks, LockKeyhole, Mail, Megaphone, MessageSquareHeart, MonitorPlay, Settings, ShieldAlert, UserRoundX, Users, Video } from "lucide-react";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { RowCard, RowCards } from "@/components/RowCard";
import { waitingAppeals } from "@/lib/age-lock";
import { requireAdmin } from "@/lib/admin-log";
import { dayKey } from "@/lib/app-day";
import { ifReady } from "@/lib/new-tables";
import { PEOPLE_GROUPS, peopleCounts, type PeopleGroup } from "@/lib/people-counts";
import prisma from "@/lib/prisma";
import "./admin.css";

// The admin's start page: what needs attention, a few numbers, and links to every tool.
export default async function AdminHomePage() {
  await requireAdmin();

  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000);
  // "Today" is the day in Zambia. See lib/app-day.ts.
  const today = dayKey(now);
  const [
    pendingTeachers,
    openMistakeReports,
    openCommunityReports,
    openUserReports,
    teacherChanges,
    counts,
    activePeople,
    weekPosts,
    meiToday,
    voiceToday,
    newFeedback,
    nativeWaiting,
    reportedVideos,
    reportedComments,
    ageAppeals,
  ] = await Promise.all([
    prisma.teacherApplication.count({ where: { status: "pending" } }),
    prisma.mistakeReport.count({ where: { status: "open", targetType: "app_label" } }),
    prisma.communityContentReport.count({ where: { status: "open" } }),
    prisma.userReport.count({ where: { status: "open" } }),
    ifReady(() => prisma.teacherProfile.count({ where: { pendingCountry: { not: null } } }), 0),
    peopleCounts(),
    prisma.user.count({ where: { OR: [{ conversations: { some: { updatedAt: { gte: weekAgo } } } }, { sessions: { some: { startedAt: { gte: weekAgo } } } }, { communityQuestions: { some: { createdAt: { gte: weekAgo } } } }] } }),
    prisma.communityQuestion.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.meiUsage.aggregate({ where: { day: today }, _sum: { count: true } }),
    prisma.geminiVoiceUsage.findUnique({ where: { day: today }, select: { count: true } }),
    ifReady(() => prisma.feedback.count({ where: { status: "new" } }), 0),
    ifReady(() => prisma.nativeSpeakerRequest.count({ where: { status: "waiting" } }), 0),
    ifReady(() => prisma.teachingVideo.count({ where: { reports: { some: { status: "open" } } } }), 0),
    ifReady(() => prisma.teachingVideoComment.count({ where: { reports: { some: { status: "open" } } } }), 0),
    waitingAppeals(),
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
    {
      href: "/admin/teacher-videos",
      icon: <Clapperboard size={22} aria-hidden="true" />,
      label: { py: "Jǔbào de shìpín", en: "Reported videos and comments" },
      count: reportedVideos + reportedComments,
      countLabel: { py: "Wèi chǔlǐ", en: "Open" },
      urgent: reportedVideos + reportedComments > 0,
    },
    {
      href: "/admin/age-locks",
      icon: <LockKeyhole size={22} aria-hidden="true" />,
      label: { py: "Suǒ shàng de zhànghào", en: "Age locks, under 18" },
      count: ageAppeals,
      countLabel: { py: "Děng nǐ huídá", en: "Waiting for you" },
      urgent: ageAppeals > 0,
    },
  ];

  const tools = [
    { href: "/admin/setup", icon: ListChecks, label: { py: "Jiǎnchá shèzhì", en: "Setup check" }, help: { py: "Kàn shénme hái méi zhǔnbèi hǎo", en: "See which setting or store is missing." } },
    { href: "/admin/users", icon: Users, label: { py: "Yònghù", en: "People" }, help: { py: "Zhǎo rén, gǎi juésè, tíngyòng", en: "Find people, change a role, suspend." } },
    { href: "/admin/teacher-videos", icon: Clapperboard, label: { py: "Lǎoshī de shìpín", en: "Teacher videos" }, help: { py: "Yǐncáng huò shānchú shìpín", en: "Hide or delete teaching videos." } },
    { href: "/admin/welcome-videos", icon: MonitorPlay, label: { py: "Huānyíng shìpín", en: "Welcome videos" }, help: { py: "Nǐ zìjǐ de shìpín, gěi xīn lái de rén", en: "Your own short videos, in eight places of the app." } },
    { href: "/admin/emails", icon: Mail, label: { py: "Kàn yóujiàn", en: "Email preview" }, help: { py: "Kànkan yóujiàn shì shénme yàngzi", en: "See how the emails of the app look." } },
    { href: "/admin/sounds", icon: AudioLines, label: { py: "Jiǎnchá shēngyīn", en: "Check the sounds" }, help: { py: "Tīng měi gè duǎnyǔ, chóng zuò bú duì de", en: "Hear every phrase, and make a wrong one again." } },
    { href: "/admin/videos", icon: Video, label: { py: "Duōyú de shìpín", en: "Loose videos" }, help: { py: "Méiyǒu shēnqǐng yòng de shìpín", en: "Application videos nobody uses." } },
    { href: "/admin/labels", icon: Languages, label: { py: "Biāoqiān", en: "Labels" }, help: { py: "Gǎi pīnyīn huò Yīngwén", en: "Correct the pinyin or English in the app." } },
    { href: "/admin/lessons", icon: BookOpen, label: { py: "Kèchéng", en: "Lessons" }, help: { py: "Gǎi kèchéng de zì", en: "Change the words of a lesson." } },
    { href: "/admin/announcement", icon: Megaphone, label: { py: "Gōnggào", en: "Announcement" }, help: { py: "Gěi suǒyǒu rén de xiāoxi", en: "A message for everybody." } },
    { href: "/admin/settings", icon: Settings, label: { py: "Shèzhì", en: "Settings" }, help: { py: "Kāiguān, duì suǒyǒu rén yǒuxiào", en: "Switches for the whole app." } },
    { href: "/admin/plans", icon: HeartHandshake, label: { py: "Jìhuà yùlǎn", en: "Plans preview" }, help: { py: "Jìhuà hé fùkuǎn, hái méi dǎkāi", en: "Plans and payments, before anybody sees them." } },
    { href: "/admin/log", icon: Activity, label: { py: "Cāozuò jìlù", en: "Activity log" }, help: { py: "Nǐ zuò guo shénme", en: "What you did and when." } },
  ];
  const stats = [
    [{ py: "Zhè zhōu huóyuè", en: "Active this week" }, activePeople],
    [{ py: "Zhè zhōu de tiězi", en: "Posts this week" }, weekPosts],
    [{ py: "Jīntiān gěi Mei de xiāoxi", en: "Mei messages today" }, meiToday._sum.count ?? 0],
    [{ py: "Jīntiān de xīn shēngyīn", en: "New voice clips today" }, voiceToday?.count ?? 0],
  ] as const;

  const totalUrgent = cards.filter((c) => c.urgent).length;

  return (
    <section className="admin-home" aria-labelledby="admin-title">

      <PageHeader
        back="/me/settings"
        id="admin-title"
        title={{ py: "Guǎnlǐ zhōngxīn", en: "Admin room" }}
        help={totalUrgent === 0 ? { py: "Dōu chǔlǐ hǎo le", en: "Everything is clear." } : { py: `Yǒu ${totalUrgent} gè dìfang yào kàn`, en: `${totalUrgent} ${totalUrgent === 1 ? "part needs" : "parts need"} you.` }}
      />

      {/* How many people use the app. Each number opens the People list with only these people. */}
      <h2 className="admin-heading"><Bi label={{ py: "Yònghù", en: "People" }} align="start" reportable={false} /></h2>
      {counts ? (
        <ul className="card admin-stats">
          {(Object.keys(PEOPLE_GROUPS) as PeopleGroup[]).map((group) => (
            <li key={group}>
              <Link href={`/admin/users?group=${group}`} prefetch={false} className="admin-stat"><strong>{counts[group]}</strong><Bi label={PEOPLE_GROUPS[group]} align="start" reportable={false} /></Link>
              {group === "teacher" && pendingTeachers > 0 && <Link href="/admin/teachers" className="admin-stat-more"><Bi label={{ py: "Děngdài shěnchá", en: `${pendingTeachers} waiting for your approval` }} align="start" reportable={false} /></Link>}
            </li>
          ))}
        </ul>
      ) : <div className="card"><Help label={{ py: "Xiànzài bù néng shǔ", en: "The numbers cannot be read now. Please reload the page." }} /></div>}
      <Help label={{ py: "Bù bāokuò nǐ hé bèi tíngyòng de rén. Fǎngwèn cìshù zài Vercel, Analytics", en: "Without you and suspended people. For visits and pages, open Vercel, Analytics." }} />

      {/* Count cards */}
      <h2 className="admin-heading"><Bi label={{ py: "Yào nǐ kàn de", en: "Needs you" }} align="start" reportable={false} /></h2>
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

      <RowCards label="Admin tools">
        {tools.map((tool) => <RowCard key={tool.href} href={tool.href} icon={tool.icon} title={tool.label} help={tool.help} />)}
      </RowCards>

      <h2 className="admin-heading"><Bi label={{ py: "Shǐyòng qíngkuàng", en: "Use of the app" }} align="start" reportable={false} /></h2>
      <ul className="card admin-stats">
        {stats.map(([label, value]) => <li key={label.en}><span className="admin-stat"><strong>{value}</strong><Bi label={label} align="start" reportable={false} /></span></li>)}
      </ul>
    </section>
  );
}
