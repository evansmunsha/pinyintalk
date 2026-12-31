import Link from "next/link";
import { Camera, MessageSquareHeart, Settings, Shield, UserPlus, UserRound } from "lucide-react";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { PageHeader } from "@/components/PageHeader";
import { RowCard, RowCards } from "@/components/RowCard";
import { UserAvatar } from "@/components/UserAvatar";
import { personKind } from "@/lib/person-kind";
import { HELP, T } from "@/lib/ui-text";

// The Me page: who you are, two big buttons, and two shortcuts: people who wait for an answer, and writing to us.
// Notifications have the bell at the top, and blocked people are under People and privacy.
// The admin also has the way to the Admin room here. The same row is in Settings, and in no third place.
// Nothing can be changed here. Every setting is in one place only, under Settings (app/(app)/me/settings).
export function MeShell({ userId, name, imageUrl, role, nativeSpeaker, waitingRequests, adminWaiting = null }: { userId: string; name: string; imageUrl: string | null; role: string; nativeSpeaker: boolean; /** People who wait for a yes to follow. */ waitingRequests: number; /** Only for the admin: people who wait for an answer about an age lock. Null for everybody else, and then nothing shows. */ adminWaiting?: number | null }) {
  return (
    <section className="stack-page" aria-labelledby="me-title">
      <PageHeader id="me-title" title={T.me} help={HELP.me} />

      {/* The picture on the left. The name and the badges are under each other on the right. */}
      <div className="card me-card">
        <div className="me-picture" data-kind={personKind(role, nativeSpeaker)}>
          <span className="me-picture-ring"><UserAvatar name={name} imageUrl={imageUrl} size={88} /></span>
          <Link href="/me/settings/profile" className="me-picture-edit" aria-label="Change your picture" title="Change your picture"><Camera size={18} aria-hidden="true" /></Link>
        </div>
        <div className="me-words">
          <strong className="me-name">{name}</strong>
          <CommunityRoleBadge role={role} nativeSpeaker={nativeSpeaker} reportable={false} />
        </div>
      </div>

      <div className="me-buttons">
        <Link href={`/people/${encodeURIComponent(userId)}`} className="button primary">
          <UserRound size={20} aria-hidden="true" />
          <Bi label={{ py: "Kàn wǒ de zīliào", en: "View my profile" }} reportable={false} />
        </Link>
        <Link href="/me/settings" className="button">
          <Settings size={20} aria-hidden="true" />
          <Bi label={T.settings} reportable={false} />
        </Link>
      </div>

      {adminWaiting !== null && (
        <RowCards label="Admin">
          <RowCard href="/admin" icon={Shield} title={{ py: "Guǎnlǐ", en: "Admin room" }} help={HELP.settingsAdmin} count={adminWaiting} />
        </RowCards>
      )}

      <RowCards label="Shortcuts">
        <RowCard href="/me/settings/people/requests" icon={UserPlus} title={{ py: "Guānzhù qǐngqiú", en: "Follow requests" }} help={HELP.shortcutRequests} count={waitingRequests} />
        <RowCard href="/me/settings/help" icon={MessageSquareHeart} title={{ py: "Fāsòng fǎnkuì", en: "Send feedback" }} help={HELP.shortcutFeedback} />
      </RowCards>
    </section>
  );
}
