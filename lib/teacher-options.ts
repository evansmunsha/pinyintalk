import { z } from "zod";
import countryList from "@/lib/data/countries.json";
import type { Label } from "@/lib/ui-text";

// Choices and checks for the teacher application. The form and the server use the same rules.

export const REAPPLY_DAYS = 14;
export const BIO_MIN = 50;
export const BIO_MAX = 600;

export const TEACHER_TOPICS: Record<string, Label> = {
  speaking: { py: "Kǒuyǔ", en: "Speaking" },
  tones: { py: "Shēngdiào", en: "Tones" },
  pronunciation: { py: "Fāyīn", en: "Pronunciation" },
  listening: { py: "Tīnglì", en: "Listening" },
  daily: { py: "Rìcháng huìhuà", en: "Daily conversation" },
  travel: { py: "Lǚxíng", en: "Travel" },
  business: { py: "Shāngwù", en: "Business" },
  grammar: { py: "Yǔfǎ", en: "Grammar" },
  children: { py: "Értóng", en: "Teaching children" },
};

export const TEACHER_LEVELS: Record<string, Label> = {
  beginner: { py: "Chūjí", en: "Beginner" },
  learner: { py: "Zhōngjí", en: "Intermediate" },
  advanced: { py: "Gāojí", en: "Advanced" },
};

export const LANGUAGE_LEVELS: Record<string, Label> = {
  basic: { py: "Jīběn", en: "Basic" },
  good: { py: "Liánghǎo", en: "Good" },
  fluent: { py: "Liúlì", en: "Fluent" },
  native: { py: "Mǔyǔ", en: "Native" },
};

// Two-letter country codes. The browser and the server turn them into English names.
// Fixed names, because phones and the server can spell or sort country names differently.
const countryNames: Record<string, string> = countryList;
const COUNTRY_CODES = Object.keys(countryNames);
export const countryName = (code: string) => countryNames[code] ?? code;
export const COUNTRIES = COUNTRY_CODES.map((code) => ({ code, name: countryName(code) }));

const noHanzi = (text: string) => !/[㐀-鿿]/.test(text);
const country = z.string().refine((code) => COUNTRY_CODES.includes(code), "Choose your country from the list.");

export type TeacherLanguage = { name: string; level: string };

export const teacherFormSchema = z.object({
  displayName: z.string().trim().min(2, "Write the name learners will see.").max(60).refine(noHanzi, "Please use pinyin or English letters."),
  country,
  livingIn: country.or(z.literal("")),
  languages: z.array(z.object({
    name: z.string().trim().min(2, "Write the name of each language.").max(40).refine(noHanzi, "Please use pinyin or English letters."),
    level: z.string().refine((level) => level in LANGUAGE_LEVELS, "Choose a level for each language."),
  })).min(1, "Add at least one language.").max(8),
  nativeMandarin: z.boolean(),
  bio: z.string().trim().min(BIO_MIN, `Write at least ${BIO_MIN} characters about you.`).max(BIO_MAX).refine(noHanzi, "Please use pinyin, not Chinese characters."),
  yearsTeaching: z.number({ error: "Write how many years you have taught." }).int().min(0).max(70),
  topics: z.array(z.string().refine((topic) => topic in TEACHER_TOPICS)).min(1, "Choose at least one topic."),
  levelsTaught: z.array(z.string().refine((level) => level in TEACHER_LEVELS)).min(1, "Choose at least one level."),
  // Only secure web links are allowed, because learners will open this page.
  lessonUrl: z.string().trim().max(300).refine((value) => value === "" || isSafeLink(value), "The lesson link must start with https://"),
  videoPath: z.string().max(200).nullable(),
  agreed: z.boolean().refine(Boolean, "Please agree to the rules."),
});

export type TeacherFormValues = z.infer<typeof teacherFormSchema>;

// True only for normal https web links. This stops links that could run code or hide a password.
export function isSafeLink(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.includes(".") && !url.username && !url.password;
  } catch {
    return false;
  }
}

// Reads the saved list of languages safely.
export function readLanguages(value: unknown): TeacherLanguage[] {
  const parsed = z.array(z.object({ name: z.string(), level: z.string() })).safeParse(value);
  return parsed.success ? parsed.data : [];
}
