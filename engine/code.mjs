// Code morphs: <film>/code/<name>.steps.json = { "lang": "js", "theme": "github-light", "steps": ["code v1", "code v2", …] }
// → <film>/code/<name>.tokens.json with magic-move keyed tokens per step (stable keys across steps), for lf/code.
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createHighlighter } from "shiki";
import { codeToKeyedTokens, createMagicMoveMachine } from "shiki-magic-move/core";

export async function buildCode(dir) {
  const cdir = join(dir, "code"); if (!existsSync(cdir)) return [];
  const jobs = readdirSync(cdir).filter((f) => f.endsWith(".steps.json"));
  const done = [];
  for (const f of jobs) {
    const spec = JSON.parse(readFileSync(join(cdir, f), "utf8"));
    const lang = spec.lang || "js", theme = spec.theme || "github-light";
    const hl = await createHighlighter({ themes: [theme], langs: [lang] });
    const machine = createMagicMoveMachine((code) => codeToKeyedTokens(hl, code, { lang, theme }));
    const steps = spec.steps.map((code) => { const r = machine.commit(code); return { code, bg: r.current.bg, fg: r.current.fg, tokens: r.current.tokens.map((t) => ({ key: t.key, content: t.content, color: t.color, fontStyle: t.fontStyle || 0 })) }; });
    const out = join(cdir, f.replace(".steps.json", ".tokens.json"));
    writeFileSync(out, JSON.stringify({ lang, theme, steps }, null, 1));
    done.push(out);
  }
  return done;
}
