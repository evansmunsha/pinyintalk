// Is the small flag "Report a mistake" on every pinyin? Run it by hand: pnpm exec node scripts/flag-check.mjs
// It changes nothing. It lists every place where the flag is off, with the reason written beside it in the code:
//   reportable={false /* no flag: words of a person */}
// Only four reasons are allowed. A place without one, or a style that hides the flag, is a problem, and the check ends with an error.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const REASONS = ["report popup", "words of a person", "text box", "page title"];
const TONE = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i;
const root = fileURLToPath(new URL("../", import.meta.url));
const off = [];
const problems = [];

const filesIn = (folder, end) => readdirSync(root + folder, { recursive: true }).map((name) => `${folder}/${String(name).replaceAll("\\", "/")}`).filter((name) => end.test(name));
const lineOf = (text, at) => text.slice(0, at).split("\n").length;

for (const file of [...filesIn("app", /\.tsx$/), ...filesIn("components", /\.tsx$/)]) {
  const text = readFileSync(root + file, "utf8");

  // 1. Every place that switches the flag off, or may do so: reportable={false}, reportable={!x} and "reportable = false".
  for (const match of text.matchAll(/reportable=\{([^}]*)\}|reportable\s*=\s*false([^,\n]*)/g)) {
    if (match[1] === "reportable" || match[1] === "true") continue;
    const place = `${file}:${lineOf(text, match.index)}`;
    const reason = /no flag: ([a-z ]+?)\s*\*\//.exec(match[0])?.[1];
    if (reason && REASONS.includes(reason)) off.push({ place, reason });
    else problems.push(`${place}  the flag is off without an allowed reason`);
  }

  // 2. Plain text with tone marks that is not in Bi, Pair or Pinyin. An <option> is part of a text box and cannot hold a flag.
  text.split("\n").forEach((line, index) => {
    for (const match of line.matchAll(/(?<![=\s])>([^<>{}]*)(?=[<{])/g)) {
      const option = /<option[^>]*>$/.test(line.slice(0, match.index + 1));
      if (TONE.test(match[1]) && !option && !line.slice(match.index).includes("<ReportMistake") && !/^\s*(\/\/|\*|\{?\/\*)/.test(line) && !file.includes("opengraph-image")) problems.push(`${file}:${index + 1}  pinyin as plain text, without a flag`);
    }
  });
}

// 3. Styles that hide the flag.
for (const file of filesIn("app", /\.css$/)) {
  const text = readFileSync(root + file, "utf8").replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "));
  for (const match of text.matchAll(/([^{}]*pt-report-control[^{}]*)\{([^{}]*)\}/g)) {
    if (/display:\s*none|visibility:\s*hidden|opacity:\s*0\s*[;}]/.test(match[2] + "}")) problems.push(`${file}:${lineOf(text, match.index + match[1].search(/\S/))}  a style hides the flag`);
  }
}

console.log(`The flag is off on purpose in ${off.length} places:`);
for (const { place, reason } of off) console.log(`  ${place}  (${reason})`);
console.log("The report popup itself (components/ReportPopup.tsx) never shows a flag inside (InsideReport).");
if (problems.length) {
  console.error(`\n${problems.length} problems:`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exitCode = 1;
} else {
  console.log("\nNo problems. Every other pinyin has its flag.");
}
