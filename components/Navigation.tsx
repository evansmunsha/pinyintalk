"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, History, Home, MessageCircle, UserRound, Users } from "lucide-react";
import { Bi } from "@/components/Bi";
import { T } from "@/lib/ui-text";

const TABS = [
  { href: "/dashboard", label: T.home, icon: Home, match: ["/dashboard"] },
  { href: "/learn", label: T.learn, icon: BookOpen, match: ["/learn", "/review", "/phrases"] },
  { href: "/mei", label: T.mei, icon: MessageCircle, match: ["/mei"] },
  { href: "/community", label: T.community, icon: Users, match: ["/community"] },
  { href: "/history", label: T.history, icon: History, match: ["/history"] },
  { href: "/me", label: T.me, icon: UserRound, match: ["/me"] },
];

// The menu: a fixed bar at the bottom on phones, a side bar on computers.
export default function Navigation({ pendingInvitationCount, unreadNotifications }: { pendingInvitationCount: number; unreadNotifications: number }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="pt-sidebar fixed inset-x-0 bottom-0 z-20 flex border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-56 md:flex-col md:gap-1 md:border-r md:border-t-0 md:p-3"
    >
      <span className="pt-brand hidden items-center gap-2 px-3 py-4 text-xl font-bold text-teal-700 md:flex">
        <Image src="/icons/icon-b-pin.svg" alt="" width={32} height={32} unoptimized />
        Pinyin Talk
      </span>
      {TABS.map((t) => {
        const active = t.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
        const Icon = t.icon;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-label={t.label.en}
            aria-current={active ? "page" : undefined}
            className={`pt-nav-link relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-sm md:min-h-12 md:flex-none md:flex-row md:justify-start md:gap-3 md:px-3 md:text-base ${
              active ? "pt-nav-link-active text-teal-700 md:bg-teal-50" : "text-stone-500"
            }`}
          >
            <Icon className="pt-nav-icon" aria-hidden="true" />
            <span className="pt-nav-label">
              <Bi label={t.label} className="md:items-start md:text-left" />
            </span>
            {t.href === "/me" && unreadNotifications > 0 && (
              <span className="pt-invitation-badge absolute right-2 top-1 px-2 py-0.5 text-xs md:right-3 md:top-1/2 md:-translate-y-1/2" aria-label={`${unreadNotifications} new notifications`}>
                {unreadNotifications > 9 ? "9+" : unreadNotifications}
              </span>
            )}
            {t.href === "/community" && pendingInvitationCount > 0 && (
              <span className="pt-invitation-badge absolute right-2 top-1 px-2 py-0.5 text-xs md:right-3 md:top-1/2 md:-translate-y-1/2" aria-label={`${pendingInvitationCount} pending invitations`}>
                {pendingInvitationCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
