import Link from "next/link";
import { Bell, ChevronRight, GraduationCap, KeyRound, LifeBuoy, Shield, UserPen, UsersRound, Volume2 } from "lucide-react";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { SignOutButton } from "@/components/SignOutButton";
import { isMistakeReportAdmin } from "@/lib/admin";
import { waitingRequestCount } from "@/lib/follow";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { T, type Label } from "@/lib/ui-text";

type Card = { href: string; icon: typeof Bell; label: Label; help: string; count?: number };

// The Settings page: one card for each kind of setting. Every setting of the app is in one of these places, and only there.
export default async function SettingsPage() {
  const userId = await requireUserId();
  const [user, applied, isAdmin, waiting] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true } }),
    prisma.teacherApplication.findFirst({ where: { userId }, select: { id: true } }),
    isMistakeReportAdmin(userId),
    waitingRequestCount(userId),
  ]);
  const cards: Card[] = [
    { href: "/me/settings/profile", icon: UserPen, label: { py: "Gèrén zīliào", en: "Profile" }, help: "Your picture, name, About me, level and Native speaker badge." },
    // Only for teachers and people who applied. Others find "Apply to teach" in the Community.
    ...(user.role === "teacher" || applied ? [{ href: "/me/settings/teaching", icon: GraduationCap, label: { py: "Jiāoxué zīliào", en: "Teaching profile" }, help: "What learners see when they find you in Find a teacher." }] : []),
    { href: "/me/settings/account", icon: KeyRound, label: { py: "Zhànghào hé ānquán", en: "Account and security" }, help: "Your email, password, your data, and Delete account." },
    { href: "/me/settings/notifications", icon: Bell, label: { py: "Tōngzhī", en: "Notifications" }, help: "Choose what you want to hear about." },
    { href: "/me/settings/people", icon: UsersRound, label: { py: "Rén hé yǐnsī", en: "People and privacy" }, help: "Private profile, follow requests, who can invite you, and blocked people.", count: waiting },
    { href: "/me/settings/voice", icon: Volume2, label: { py: "Yǔyīn", en: "Voice" }, help: "Choose if you hear English after the Chinese." },
    { href: "/me/settings/help", icon: LifeBuoy, label: { py: "Fǎnkuì hé bāngzhù", en: "Feedback and help" }, help: "Write to us, what the badges mean, About, and the rules." },
  ];

  return (
    <section className="stack-page">
      <BackLink href="/me" />
      <h1><Bi label={T.settings} /></h1>
      <nav className="settings-cards" aria-label="Settings">
        {cards.map(({ href, icon: Icon, label, help, count }) => (
          <Link key={href} href={href} className="card settings-card">
            <Icon size={24} aria-hidden="true" />
            <span className="settings-card-words">
              <Bi label={label} reportable={false} />
              <span className="form-help">{help}</span>
            </span>
            {count ? <span className="pt-invitation-badge px-2 text-xs" aria-label={`${count} waiting`}>{count}</span> : null}
            <ChevronRight size={18} aria-hidden="true" />
          </Link>
        ))}
      </nav>
      {isAdmin && <Link href="/admin" className="button"><Shield size={16} aria-hidden="true" /><Bi label={{ py: "Guǎnlǐ", en: "Admin room" }} reportable={false} /></Link>}
      <SignOutButton />
    </section>
  );
}
