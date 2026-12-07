#!/usr/bin/env node
// Token-leak check (DESIGN.md rule 2/3): no hex colours in page/component code or css outside design/tokens.css.
// Exempt: data/ (palettes), ProcessScene/FlavorWheel/BottleVisual (illustrations), lib/recap.ts (printable export), Qr.tsx (canvas).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const root = new URL("../web/src/", import.meta.url).pathname;
const EXEMPT = [/design\/tokens\.css$/, /\/data\//, /ProcessScene|FlavorWheel|BottleVisual|icons\.tsx|Qr\.tsx/, /lib\/recap\.ts$/, /__tests__/];
const HEX = /#[0-9a-fA-F]{3,8}\b/g;
let bad = 0;
(function walk(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    if (!/\.(tsx?|css)$/.test(n) || EXEMPT.some((r) => r.test(p))) continue;
    readFileSync(p, "utf8").split("\n").forEach((line, i) => {
      const m = line.match(HEX);
      if (m && !/^\s*(\/\/|\/\*|\*)/.test(line)) { bad++; console.log(`${p.replace(root, "web/src/")}:${i + 1}  ${m.join(" ")}`); }
    });
  }
})(root);
console.log(bad ? `\n${bad} hard-coded colour(s). Use tokens (see DESIGN.md).` : "design check: no hard-coded colours");
process.exit(bad ? 1 : 0);
