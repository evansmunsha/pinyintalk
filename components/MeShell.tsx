import Link from "next/link";
import { Settings, UserRound } from "lucide-react";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { UserAvatar } from "@/components/UserAvatar";
import { T } from "@/lib/ui-text";

// The Me page: who you are, and two buttons. Everything a person can change is under Settings (app/(app)/me/settings).
export function MeShell({ userId, name, imageUrl, role, nativeSpeaker }: { userId: string; name: string; imageUrl: string | null; role: string; nativeSpeaker: boolean }) {
  return (
    <section className="stack-page" aria-labelledby="me-title">
      <h1 id="me-title"><Bi label={T.me} /></h1>
      <div className="card me-top">
        <UserAvatar name={name} imageUrl={imageUrl} size={88} />
        <strong className="me-name">{name}</strong>
        <CommunityRoleBadge role={role} nativeSpeaker={nativeSpeaker} reportable={false} />
        <Link href={`/people/${encodeURIComponent(userId)}`} className="button primary me-big">
          <UserRound size={20} aria-hidden="true" />
          <Bi label={{ py: "Kàn wǒ de zīliào", en: "View my profile" }} reportable={false} />
        </Link>
        <Link href="/me/settings" className="button me-big">
          <Settings size={20} aria-hidden="true" />
          <Bi label={T.settings} reportable={false} />
        </Link>
      </div>
    </section>
  );
}
