import type { Metadata } from "next";
import { after } from "next/server";
import Navigation from "@/components/Navigation";
import { LiveUpdates } from "@/components/LiveUpdates";
import { NotificationBell } from "@/components/NotificationBell";
import { PwaInstallButton } from "@/components/PwaInstallButton";
import { ToneLegend } from "@/components/ToneLegend";
import { ThemeToggle } from "@/components/ThemeToggle";
import { requireUserId } from "@/lib/session";
import { AnnouncementBanner } from "@/components/AnnouncementBanner";
import { CommunityGate, EmailBanner } from "@/components/CommunityGate";
import { markActive } from "@/lib/active-mark";
import { lockedIds } from "@/lib/age-lock";
import { isMistakeReportAdmin } from "@/lib/admin";
import { adultState } from "@/lib/adult";
import { dayInZambia } from "@/lib/dates";
import { emailRule } from "@/lib/email-check";
import { ifReady } from "@/lib/new-tables";
import { openCards } from "@/lib/seen-cards";
import type { CardName } from "@/lib/seen-card-names";
import { unreadCount } from "@/lib/notify";
import prisma from "@/lib/prisma";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

// The frame around every signed in page: menu, small top bar and banners.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const userId = await requireUserId();
  after(() => markActive(userId));
  const [pendingInvitationCount, unread, email, adult, announcement] = await Promise.all([
    prisma.directMessageInvitation.count({ where: { recipientId: userId, status: "pending", senderId: { notIn: await lockedIds() } } }),
    unreadCount(userId),
    emailRule(userId),
    adultState(userId),
    ifReady(() => prisma.announcement.findFirst({ where: { active: true }, orderBy: { createdAt: "desc" }, select: { id: true, py: true, en: true } }), null),
  ]);
  // Accounts from before the tick box "I am 18 or older" get one question. The admin does not.
  const askAdult = adult === "ask" && !(await isMistakeReportAdmin(userId));
  // What the person closed before stays away, on every device. The line about the email stays until it is confirmed.
  const banners: CardName[] = announcement ? [`announcement:${announcement.id}` as const] : [];
  const open = banners.length ? await openCards(userId, banners) : new Set<CardName>();
  return (
    <div className="pt-app-shell min-h-dvh bg-stone-50">
      <Navigation pendingInvitationCount={pendingInvitationCount} />
      <main className="pt-main mx-auto w-full px-4 pb-28 pt-6 md:ml-56 md:w-auto md:max-w-none md:px-8 md:pb-10">
        <div className="pt-main-inner">
          <div className="pt-topbar mb-5 flex items-center justify-end gap-2">
            <NotificationBell initialUnread={unread} />
            <ThemeToggle />
            <PwaInstallButton />
            <ToneLegend />
          </div>
          {announcement && open.has(`announcement:${announcement.id}`) && <AnnouncementBanner key={announcement.id} announcement={announcement} />}
          {email.ask && <EmailBanner blocked={email.blocked} from={email.from && dayInZambia(email.from)} />}
          <div className="pt-page-content">{children}</div>
        </div>
      </main>
      <CommunityGate askAdult={askAdult} />
      <LiveUpdates />
    </div>
  );
}
