// PATH: app/(app)/admin/page.tsx
import Link from "next/link";
import {
  FileWarning,
  GraduationCap,
  ShieldAlert,
  UserRoundX,
} from "lucide-react";
import { Bi } from "@/components/Bi";
import { isMistakeReportAdmin } from "@/lib/admin";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import "./admin.css";

export default async function AdminHomePage() {
  const userId = await requireUserId();
  if (!(await isMistakeReportAdmin(userId))) {
    const { notFound } = await import("next/navigation");
    notFound();
  }

  const [
    pendingTeachers,
    openMistakeReports,
    openCommunityReports,
    openUserReports,
  ] = await Promise.all([
    prisma.teacherApplication.count({ where: { status: "pending" } }),
    prisma.mistakeReport.count({ where: { status: "open", targetType: "app_label" } }),
    prisma.communityContentReport.count({ where: { status: "open" } }),
    prisma.userReport.count({ where: { status: "open" } }),
  ]);

  const cards = [
    {
      href: "/admin/teachers",
      icon: <GraduationCap size={22} aria-hidden="true" />,
      label: { py: "Lǎoshī shēnqǐng", en: "Teacher applications" },
      count: pendingTeachers,
      countLabel: { py: "Děngdài shěnchá", en: "Pending" },
      urgent: pendingTeachers > 0,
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
      href: "/admin/community-reports",
      icon: <UserRoundX size={22} aria-hidden="true" />,
      label: { py: "Yònghu bàogào", en: "User reports" },
      count: openUserReports,
      countLabel: { py: "Wèi chǔlǐ", en: "Open" },
      urgent: openUserReports > 0,
    },
  ];

  const totalUrgent = cards.filter((c) => c.urgent).length;

  return (
    <section className="admin-home" aria-labelledby="admin-title">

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

    </section>
  );
}
