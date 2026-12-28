import { Bi } from "@/components/Bi";
import { COMMUNITY_ROLE_LABELS } from "@/lib/ui-text";

const COLORS: Record<string, string> = {
  beginner: "bg-sky-100 text-sky-900",
  learner: "bg-teal-100 text-teal-900",
  advanced: "bg-violet-100 text-violet-900",
  teacher: "bg-amber-100 text-amber-950",
  nativeSpeaker: "bg-indigo-100 text-indigo-900",
};

// The badge beside a person's name. This is the only place that decides which badge a person gets:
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
  const badges = [role === "teacher" && "teacher", nativeSpeaker && "nativeSpeaker"].filter((badge): badge is string => Boolean(badge));
  if (badges.length === 0) badges.push(role in COMMUNITY_ROLE_LABELS ? role : "beginner");
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {(single ? badges.slice(0, 1) : badges).map((badge) => (
        <span key={badge} className={`inline-flex border px-2 py-1 ${COLORS[badge]}`} style={{ borderRadius: "8px" }}>
          <Bi label={COMMUNITY_ROLE_LABELS[badge]} reportable={reportable} />
        </span>
      ))}
    </span>
  );
}
