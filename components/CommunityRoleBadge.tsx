import { BookOpen, Globe, GraduationCap, Sprout, Star } from "lucide-react";
import { Bi } from "@/components/Bi";
import { PERSON_KINDS, personKind, type PersonKind } from "@/lib/person-kind";
import { COMMUNITY_ROLE_LABELS } from "@/lib/ui-text";

// Each kind of person has its own icon, word and colour, always together. The colours are in app/globals.css.
const ICONS: Record<PersonKind, typeof Sprout> = {
  beginner: Sprout,
  learner: BookOpen,
  advanced: Star,
  teacher: GraduationCap,
  nativeSpeaker: Globe,
};

// One badge: icon and word with a thin coloured line around them.
export function KindBadge({ kind, reportable = false }: { kind: PersonKind; reportable?: boolean }) {
  const Icon = ICONS[kind];
  return (
    <span className="kind-badge" data-kind={kind}>
      <Icon size={16} aria-hidden="true" />
      <Bi label={COMMUNITY_ROLE_LABELS[kind]} reportable={reportable} />
    </span>
  );
}

// The badge beside a person's name. Which badge a person gets is decided in lib/person-kind.ts:
// teachers and native speakers show those roles and never a learner level.
export function CommunityRoleBadge({
  role,
  nativeSpeaker,
  single = false,
  reportable = true,
}: {
  role: string;
  nativeSpeaker: boolean;
  /** Post cards show one badge at most. Profiles show both Teacher and Native speaker. */
  single?: boolean;
  reportable?: boolean;
}) {
  const kind = personKind(role, nativeSpeaker);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <KindBadge kind={kind} reportable={reportable} />
      {!single && kind === "teacher" && nativeSpeaker && <KindBadge kind="nativeSpeaker" reportable={reportable} />}
    </span>
  );
}

// What each badge means, in a few words.
const MEANINGS: Record<PersonKind, { py: string; en: string }> = {
  beginner: { py: "Gāng kāishǐ xué Zhōngwén", en: "Just started learning Mandarin" },
  learner: { py: "Zhèngzài xué Zhōngwén", en: "Learning Mandarin for some time" },
  advanced: { py: "Zhōngwén hěn hǎo", en: "Speaks Mandarin well" },
  teacher: { py: "Guǎnlǐyuán pīzhǔn de lǎoshī", en: "A teacher approved by the admin" },
  nativeSpeaker: { py: "Pǔtōnghuà shì mǔyǔ", en: "Mandarin is their first language" },
};

// The small key "What the badges mean". It is on the tone guide and in the help menu at the top.
export function BadgeKey() {
  return (
    <ul className="kind-key">
      {PERSON_KINDS.map((kind) => (
        <li key={kind}>
          <KindBadge kind={kind} />
          <Bi label={MEANINGS[kind]} reportable={false} />
        </li>
      ))}
    </ul>
  );
}
