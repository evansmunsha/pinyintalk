// Checks lib/data/game-words.ts and writes the copy the word game reads: public/word-game-words.js.
// Run by hand after a change in the list: node scripts/game-words.mjs (then change CACHE_NAME in public/sw.js).
import { writeFileSync } from "node:fs";
import { GAME_WORDS } from "../lib/data/game-words.ts";

const TONE_MARK = /[\u0304\u0301\u030c\u0300]/;
const problems = [];
const pinyin = new Set();

if (GAME_WORDS.length !== 5) problems.push("There must be five levels.");
GAME_WORDS.forEach((words, index) => {
  const level = `Level ${index + 1}`;
  const meanings = new Set();
  if (words.length < 90 || words.length > 110) problems.push(`${level} has ${words.length} words.`);
  for (const [py, en] of words) {
    if (pinyin.has(py.toLowerCase())) problems.push(`${level}: ${py} is there twice.`);
    if (meanings.has(en.toLowerCase())) problems.push(`${level}: "${en}" is there twice.`);
    if (/\p{Script=Han}/u.test(py + en)) problems.push(`${level}: ${en} has a Chinese character.`);
    if (!py.split(" ").every((word) => TONE_MARK.test(word.normalize("NFD")))) problems.push(`${level}: ${py} has no tone mark.`);
    pinyin.add(py.toLowerCase());
    meanings.add(en.toLowerCase());
  }
});

if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
} else {
  const levels = GAME_WORDS.map((words) => `  [${words.map((word) => JSON.stringify(word)).join(", ")}],`).join("\n");
  writeFileSync(
    new URL("../public/word-game-words.js", import.meta.url),
    `// Made by scripts/game-words.mjs from lib/data/game-words.ts. Change the words there, never here.\nwindow.GAME_WORDS = [\n${levels}\n];\n`
  );
  console.log(`${pinyin.size} words in ${GAME_WORDS.length} levels.`);
}
