import { Globe } from "lucide-react";
import { Bi } from "@/components/Bi";
import { BookLessonsButton } from "@/components/BookLessonsButton";
import { LinkedText } from "@/components/LinkedText";
import type { TeacherProfile } from "@/generated/prisma/client";
import { isSafeLink } from "@/lib/links";
import { countryName, LANGUAGE_LEVELS, readLanguages, TEACHER_LEVELS, TEACHER_TOPICS } from "@/lib/teacher-options";
import type { Label } from "@/lib/ui-text";

const join = (keys: string[], options: Record<string, Label>): Label => {
  const labels = keys.map((key) => options[key]).filter(Boolean);
  return { py: labels.map((label) => label.py).join(", "), en: labels.map((label) => label.en).join(", ") };
};

// The country line with the globe, for example "China, lives in Zambia".
export function TeacherCountry({ country, livingIn }: { country: string; livingIn: string | null }) {
  return (
    <span className="teacher-country">
      <Globe size={16} aria-label="Country" />
      {countryName(country)}{livingIn && livingIn !== country ? `, lives in ${countryName(livingIn)}` : ""}
    </span>
  );
}

// What a teacher wrote about themselves, always in the same order. Used on the profile and in the admin room.
export function TeacherDetails({ profile, showLessons = true, links }: { profile: TeacherProfile; showLessons?: boolean; /** True when this person may share links. */ links: boolean }) {
  return (
    <div className="form-stack">
      <TeacherCountry country={profile.country} livingIn={profile.livingIn} />
      <p className="app-quote teacher-bio"><LinkedText text={profile.bio} links={links} /></p>
      <div className="form-field">
        <Bi label={{ py: "Yǔyán", en: "Languages" }} reportable={false} />
        <span>{readLanguages(profile.languages).map((item) => `${item.name} (${LANGUAGE_LEVELS[item.level]?.en ?? item.level})`).join(", ")}</span>
      </div>
      <div className="form-field">
        <Bi label={{ py: "Jiāo shénme", en: "Teaches" }} reportable={false} />
        <Bi label={join(profile.topics, TEACHER_TOPICS)} reportable={false} />
      </div>
      <div className="form-field">
        <Bi label={{ py: "Xuéshēng shuǐpíng", en: "Student levels" }} reportable={false} />
        <Bi label={join(profile.levelsTaught, TEACHER_LEVELS)} reportable={false} />
      </div>
      {profile.yearsTeaching > 0 && (
        <div className="form-field">
          <Bi label={{ py: "Jiāoxué jīngyàn", en: "Teaching experience" }} reportable={false} />
          <span>{profile.yearsTeaching} {profile.yearsTeaching === 1 ? "year" : "years"}</span>
        </div>
      )}
      {showLessons && profile.lessonUrl && isSafeLink(profile.lessonUrl) && <BookLessonsButton url={profile.lessonUrl} />}
    </div>
  );
}
