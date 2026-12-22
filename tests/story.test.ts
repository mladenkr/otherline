import test from "node:test"; import assert from "node:assert/strict"; import { load, walk, COMBOS } from "../tools/routes.ts"; import { EV_IDS } from "./ids.ts";
const S = load();
for (const c of COMBOS) test(`route ${c.disclose}/${c.route}/${c.final}`, () => {
  const w = walk(S, c), txt = (sc: RegExp) => w.lines.filter((l) => sc.test(l.scene)).map((l) => l.text).join("\n"); const after = txt(/exchange|crossing|booth|arrival|after|broadcast|erase|coin/);
  assert.deepEqual(w.battles, ["ticket", c.route === "exchange" ? "choir" : "hound", "conductor"]); assert.deepEqual(w.rewards, [1, 2]); assert.equal(w.booth, 1); assert.equal(w.flags.evidence, c.route); assert.equal(w.flags.ending, c.final);
  // nobody remembers the road not taken
  if (c.route === "exchange") assert.doesNotMatch(after, /Sudo|collar|relay\b|barriers|signal box|small shakes itself/i); else assert.doesNotMatch(after, /desk seven|handset|index card|Sakuradai|cable shaft/i);
  if (c.disclose === "keep") { assert.doesNotMatch(txt(/aftermath/), /He's trying to keep somebody off/); assert.match(txt(/booth/), /It isn't a line fault/); assert.doesNotMatch(txt(/booth/), /mackerel|dinner's at seven/); } else assert.doesNotMatch(after, /line fault/);
  if (c.final === "broadcast") assert.doesNotMatch(after, /put silence over/); else assert.doesNotMatch(after, /goes out over thirty-one/);
  // the necessary facts reach every player
  assert.match(after, /when it was due/i); assert.match(after, /one fare/i); assert.match(after, /warning somebody about me/); assert.match(after, /rang her\. And she stayed in bed/);
});
test("Midori is only in the room when she should be; radio lines are marked", () => {
  for (const c of COMBOS) for (const l of walk(S, c).lines) if (l.who === "M") { const here = ["opening", "booth", "arrival", "after", "broadcast", "erase"].includes(l.scene); assert.equal(l.ch === "radio", !here, l.id); }
});
test("every evidence card, and every stage cue, is known", () => { for (const c of COMBOS) for (const [, op, arg] of walk(S, c).stage) if (op === "evidence" && arg !== "none") assert.ok(EV_IDS.includes(arg), arg); });
test("line length fits the panel at the larger text size", () => { for (const s of Object.values(S)) for (const n of s) if (n.t === "line") assert.ok(n.text.length <= 250, `${n.id} ${n.text.length}`); });
