// Makes lib/data/label-list.json: every fixed label in the code, for the admin's label manager.
// Runs by itself before each build. Run it by hand with "pnpm labels".
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const TEXT = String.raw`"((?:[^"\\\n]|\\.)*)"`;
const PATTERNS = [
  new RegExp(String.raw`\bL\(\s*${TEXT},\s*${TEXT}\s*\)`, "g"),
  new RegExp(String.raw`\bpy:\s*${TEXT},\s*en:\s*${TEXT}`, "g"),
  new RegExp(String.raw`\bpy=${TEXT}\s+en=${TEXT}`, "g"),
];

// Every code file in a folder.
function files(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) return files(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

const labels = new Map();
for (const file of ["app", "components", "lib"].flatMap(files).sort()) {
  const code = readFileSync(file, "utf8");
  for (const pattern of PATTERNS) {
    for (const [, rawPy, rawEn] of code.matchAll(pattern)) {
      const [py, en] = [rawPy, rawEn].map((text) => JSON.parse(`"${text}"`));
      if (py && en) labels.set(`${py}\n${en}`, { py, en });
    }
  }
}
const list = [...labels.values()].sort((a, b) => (a.en < b.en ? -1 : a.en > b.en ? 1 : a.py < b.py ? -1 : 1));
writeFileSync("lib/data/label-list.json", `[\n${list.map((label) => `  ${JSON.stringify(label)}`).join(",\n")}\n]\n`);
console.log(`Saved ${list.length} labels.`);
