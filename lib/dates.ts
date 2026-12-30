import { dayKey } from "@/lib/app-day";
import { APP_TIME_ZONE } from "@/lib/config";
import type { Label } from "@/lib/ui-text";

const DIGITS = ["líng", "yī", "èr", "sān", "sì", "wǔ", "liù", "qī", "bā", "jiǔ"];

// Numbers from 0 to 99 in pinyin, for dates and times.
export function numberInPinyin(value: number): string {
  if (value < 10) return DIGITS[value];
  const tens = Math.floor(value / 10);
  const rest = value % 10;
  return `${tens === 1 ? "" : `${DIGITS[tens]} `}shí${rest ? ` ${DIGITS[rest]}` : ""}`;
}

// The day in Zambia without the year: "yī yuè shí sān rì" and "January 13".
export function dayInZambia(date: Date): Label {
  const [, month, day] = dayKey(date).split("-").map(Number);
  return { py: `${numberInPinyin(month)} yuè ${numberInPinyin(day)} rì`, en: date.toLocaleDateString("en", { month: "long", day: "numeric", timeZone: APP_TIME_ZONE }) };
}

// A full date, for example "èr líng èr liù nián sān yuè yī rì" and "Mar 1, 2026".
export function fullDateLabel(date: Date): Label {
  const year = [...String(date.getFullYear())].map((digit) => DIGITS[Number(digit)]).join(" ");
  return {
    py: `${year} nián ${numberInPinyin(date.getMonth() + 1)} yuè ${numberInPinyin(date.getDate())} rì`,
    en: date.toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" }),
  };
}

// A short time for posts: "liǎng tiān qián / 2 days ago". After a week it shows the day and month.
export function timeAgoLabel(date: Date): Label {
  const minutes = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return { py: "Gānggāng", en: "Just now" };
  const [count, unit, english] =
    minutes < 60 ? [minutes, "fēnzhōng", "minute"]
      : minutes < 1440 ? [Math.floor(minutes / 60), "xiǎoshí", "hour"]
        : [Math.floor(minutes / 1440), "tiān", "day"];
  if (unit === "tiān" && count > 7) {
    return {
      py: `${numberInPinyin(date.getMonth() + 1)} yuè ${numberInPinyin(date.getDate())} rì`,
      en: date.toLocaleDateString("en", { month: "short", day: "numeric" }),
    };
  }
  return {
    // Mandarin says "liǎng", not "èr", when counting two of something.
    py: `${count === 2 ? "liǎng" : numberInPinyin(count)} ${unit} qián`,
    en: `${count} ${english}${count === 1 ? "" : "s"} ago`,
  };
}
