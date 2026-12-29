import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Settings } from "lucide-react";
import { Bi } from "@/components/Bi";
import { MarkNotificationsRead } from "@/components/MarkNotificationsRead";
import { NoticeList } from "@/components/NoticeList";
import { listNotices, unreadCount } from "@/lib/notify";
import { requireUserId } from "@/lib/session";

const STEP = 50;
const MOST = 300;

// All notifications. Opened with "See all" in the bell. A line stays new until the person taps it or marks all as read.
export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ show?: string | string[] }> }) {
  const userId = await requireUserId();
  const wanted = Number((await searchParams).show);
  const show = Number.isInteger(wanted) ? Math.min(MOST, Math.max(STEP, wanted)) : STEP;
  // One more than we show tells us if there are older ones.
  const [found, unread] = await Promise.all([listNotices(userId, show + 1), unreadCount(userId)]);
  const items = found.slice(0, show);

  return (
    <section className="stack-page">
      <PageHeader back="/me" title={{ py: "Tōngzhī", en: "Notifications" }} help={{ py: "Huífù, diǎnzàn hé xīn de guānzhù zhě", en: "Replies, likes and new followers. Tap a line to open it." }} />
      <div className="flex flex-wrap gap-2">
        {unread > 0 && <MarkNotificationsRead />}
        <Link href="/me/settings/notifications" className="button"><Settings size={16} aria-hidden="true" /><Bi label={{ py: "Tōngzhī shèzhì", en: "Choose what you hear about" }} reportable={false} /></Link>
      </div>
      {items.length === 0
        ? <div className="card"><Bi label={{ py: "Hái méiyǒu tōngzhī", en: "Nothing yet. Replies to your posts will appear here." }} /></div>
        : <NoticeList items={items} />}
      {found.length > show && show < MOST && (
        <Link href={`/me/notifications?show=${show + STEP}`} scroll={false} className="button"><Bi label={{ py: "Kàn gèng duō", en: "Show more" }} reportable={false} /></Link>
      )}
    </section>
  );
}
