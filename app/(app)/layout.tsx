import type { Metadata } from "next";
import Navigation from "@/components/Navigation";
import { NotificationBell } from "@/components/NotificationBell";
import { PwaInstallButton } from "@/components/PwaInstallButton";
import { ToneLegend } from "@/components/ToneLegend";
import { ThemeToggle } from "@/components/ThemeToggle";
import { requireUserId } from "@/lib/session";
import { AnnouncementBanner } from "@/components/AnnouncementBanner";
import { Bi } from "@/components/Bi";
import { SendEmailCheckButton } from "@/components/AccountForms";
import { emailsReady } from "@/lib/email";
import { getEmailStatus } from "@/lib/email-check";
import { ifReady } from "@/lib/new-tables";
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
  const [pendingInvitationCount, unread, emailStatus, announcement] = await Promise.all([
    prisma.directMessageInvitation.count({ where: { recipientId: userId, status: "pending" } }),
    unreadCount(userId),
    getEmailStatus(userId),
    ifReady(() => prisma.announcement.findFirst({ where: { active: true }, orderBy: { createdAt: "desc" }, select: { id: true, py: true, en: true } }), null),
  ]);
  // The banner only helps when emails can really be sent.
  const askEmailCheck = emailStatus === "unchecked" && emailsReady();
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
          {announcement && <AnnouncementBanner key={announcement.id} announcement={announcement} />}
          {askEmailCheck && (
            <div className="app-banner">
              <Bi label={{ py: "Qǐng quèrèn nǐ de yóuxiāng", en: "Please confirm your email" }} reportable={false} />
              <SendEmailCheckButton />
            </div>
          )}
          <div className="pt-page-content">{children}</div>
        </div>
      </main>
    </div>
  );
}
