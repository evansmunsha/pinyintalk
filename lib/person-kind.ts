// The five kinds of people in the app. The badge, its icon and the glowing border all come from this one place.
// The colours are in app/globals.css (--kind-…). The icons are in components/CommunityRoleBadge.tsx.
export const PERSON_KINDS = ["beginner", "learner", "advanced", "teacher", "nativeSpeaker"] as const;
export type PersonKind = (typeof PERSON_KINDS)[number];

// Teacher is the strongest, then Native speaker, then the learner's own level.
export function personKind(role: string, nativeSpeaker: boolean): PersonKind {
  if (role === "teacher") return "teacher";
  if (nativeSpeaker) return "nativeSpeaker";
  return role === "learner" || role === "advanced" ? role : "beginner";
}
