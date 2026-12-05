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
