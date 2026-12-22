/** Walks every combination of the three binary choices through the compiled script, without a browser. */
import fs from "node:fs"; import { compile, type Script, type Line } from "../src/story/compile.ts";
export function load(): Script { const d = new URL("../content/script/", import.meta.url); return compile(fs.readdirSync(d).filter((f) => f.endsWith(".scene")).sort().map((f) => fs.readFileSync(new URL(f, d), "utf8"))); }
export interface Walk { lines: (Line & { scene: string })[]; battles: string[]; rewards: number[]; booth: number; flags: Record<string, string>; stage: [string, string, string][] }
export function walk(s: Script, pick: Record<string, string>, full = true): Walk {
  const w: Walk = { lines: [], battles: [], rewards: [], booth: 0, flags: {}, stage: [] }; let sc = "opening", pc = 0, hub = new Set<string>(), n = 0;
  for (;;) { if (n++ > 5000) throw new Error("loop in " + sc); const x = s[sc][pc]; if (!x) throw new Error("fell off " + sc);
    switch (x.t) { case "line": w.lines.push({ ...x, scene: sc }); pc++; break; case "stage": if (x.op === "set") { const [k, v] = x.arg.split("="); w.flags[k] = v; } w.stage.push([sc, x.op, x.arg]); pc++; break;
      case "if": pc = w.flags[x.flag] === x.val ? pc + 1 : x.to; break; case "jmp": case "back": pc = x.to; break; case "goto": sc = x.scene; pc = 0; hub = new Set(); break; case "act": pc++; break;
      case "choice": { if (x.prompt) w.lines.push({ ...x.prompt, scene: sc }); const v = pick[x.id] ?? x.items[0].id; if (!x.items.some((i) => i.id === v)) throw new Error("bad pick " + v); w.flags[x.id] = v; pc++; break; }
      case "hub": { const left = x.items.filter((i) => !hub.has(x.id + i.id) && (full || x.need.includes(i.id))); if (left.length) { hub.add(x.id + left[0].id); pc = left[0].at!; } else pc = x.end; break; }
      case "puzzle": { if (x.prompt && !hub.has(x.id)) w.lines.push({ ...x.prompt, scene: sc }); hub.add(x.id); if (hub.has(x.id + "ok")) { pc = x.end; break; } const it = x.items.find((i) => i.ok)!; hub.add(x.id + "ok"); pc = it.at!; break; }
      case "battle": w.battles.push(x.enemy); pc++; break; case "reward": w.rewards.push(x.slot); pc++; break; case "booth": w.booth++; pc++; break; case "finish": return w; } }
}
export const COMBOS = ["share", "keep"].flatMap((disclose) => ["exchange", "crossing"].flatMap((route) => ["broadcast", "erase"].map((final) => ({ disclose, route, final }))));
export const words = (w: Walk) => w.lines.reduce((a, l) => a + l.text.split(/\s+/).length, 0);
if (process.argv[1].endsWith("routes.ts")) { const s = load(); for (const c of COMBOS) { const a = words(walk(s, { ...c, infer: "b" })), b = words(walk(s, { ...c, infer: "b" }, false)); console.log(`${c.disclose}/${c.route}/${c.final}: ${b}–${a} words; ${(b / 140).toFixed(0)}–${(a / 140).toFixed(0)} min at 140 wpm, ${(a / 220).toFixed(0)} min at 220 wpm`); } }
