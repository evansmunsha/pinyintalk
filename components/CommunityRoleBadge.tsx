import { Bi } from "@/components/Bi";
import { COMMUNITY_ROLE_LABELS } from "@/lib/ui-text";

type Role = "beginner" | "learner" | "advanced" | "teacher";

const ROLE_COLORS: Record<Role, string> = {
  beginner: "bg-sky-100 text-sky-900",
  learner: "bg-teal-100 text-teal-900",
  advanced: "bg-violet-100 text-violet-900",
  teacher: "bg-amber-100 text-amber-950",
};

export function CommunityRoleBadge({
  role,
  nativeSpeaker = false,
  reportable = true,
}: {
  role: string;
  nativeSpeaker: boolean;
  reportable?: boolean;
}) {
  const resolvedRole = isRole(role) ? role : "beginner";
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span className={`inline-flex px-2 py-1 text-xs font-medium ${ROLE_COLORS[resolvedRole]}`} style={{ borderRadius: "8px" }}>
        <Bi label={COMMUNITY_ROLE_LABELS[resolvedRole]} reportable={reportable} />
      </span>
      {nativeSpeaker && (
        <span className="inline-flex bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-900" style={{ borderRadius: "8px" }}>
          <Bi label={COMMUNITY_ROLE_LABELS.nativeSpeaker} reportable={reportable} />
        </span>
      )}
    </span>
  );
}

function isRole(role: string): role is Role {
  return Object.prototype.hasOwnProperty.call(ROLE_COLORS, role);
}
