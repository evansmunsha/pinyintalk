import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { MarkNotificationsRead } from "@/components/MarkNotificationsRead";
import { timeAgoLabel } from "@/lib/dates";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import "../me.css";

const TITLES: Record<string, { py: string; en: string }> = {
  teacher_application_approved: { py: "Lǎoshī shēnqǐng", en: "Teacher application" },
  teacher_application_rejected: { py: "Lǎoshī shēnqǐng", en: "Teacher application" },
  teacher_application_more_information: { py: "Lǎoshī shēnqǐng", en: "Teacher application" },
  post_reply: { py: "Xīn huífù", en: "New reply" },
  mistake_report: { py: "Tiězi xiūzhèng", en: "Post correction" },
  admin_message: { py: "Guǎnlǐyuán xiāoxi", en: "Message from the admin" },
};

// The notification list. Opened from the bell on the Me page.
export default async function NotificationsPage() {
  const userId = await requireUserId();
  const notifications = await ifReady(
    () => prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, type: true, message: true, link: true, readAt: true, createdAt: true } }),
    [],
  );

  return (
    <section className="pt-me stack-page">
      <BackLink href="/me" />
      <h1><Bi label={{ py: "Tōngzhī", en: "Notifications" }} /></h1>
      {notifications.length === 0 ? (
        <div className="card"><Bi label={{ py: "Hái méiyǒu tōngzhī", en: "Nothing yet. Replies to your posts will appear here." }} /></div>
      ) : notifications.map((item) => (
        <article key={item.id} className={`card notice-card${item.readAt ? "" : " notice-card--new"}`}>
          <div className="notice-head">
            <Bi label={TITLES[item.type] ?? TITLES.admin_message} reportable={false} />
            <Bi label={timeAgoLabel(item.createdAt)} reportable={false} />
          </div>
          <p className="app-quote">{item.message}</p>
          {item.link?.startsWith("/") && <Link href={item.link} className="button"><Bi label={{ py: "Dǎkāi", en: "Open" }} reportable={false} /></Link>}
        </article>
      ))}
      {notifications.some((item) => !item.readAt) && <MarkNotificationsRead />}
    </section>
  );
}
