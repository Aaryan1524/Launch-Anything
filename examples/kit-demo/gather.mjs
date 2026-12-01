// Real data for the kit demo, read from the skill's own files (never typed in).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), SKILL = join(HERE, "..", "..");
const rows = readFileSync(join(SKILL, ".skill-forge", "failures.md"), "utf8").split("\n").filter((l) => /^\|\s*\d+\s*\|/.test(l));
const became = rows.map((l) => l.split("|").slice(-2, -1)[0].toLowerCase());
const f = { total: rows.length, defaults: became.filter((b) => b.includes("default")).length, checks: became.filter((b) => b.includes("check")).length, rules: became.filter((b) => b.includes("rule")).length };
const mr = join(SKILL, "examples", "tiny", "renders", "master-report.json");
const loud = existsSync(mr) ? JSON.parse(readFileSync(mr, "utf8")).loudness : null;
writeFileSync(join(HERE, "data.json"), JSON.stringify({ failures: f, loudness: loud, sources: { failures: ".skill-forge/failures.md", loudness: "examples/tiny/renders/master-report.json" } }, null, 2));
console.log(JSON.stringify({ failures: f, loudness: loud }));
