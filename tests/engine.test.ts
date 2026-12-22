import test from "node:test"; import assert from "node:assert/strict";
import { newBattle, act, illegal, resolveCalls, callsFor, rewardOptions, CARDS, RULES, STARTER, POOL, type Battle } from "../src/engine/combat.ts";
const mk = (enemy: any = "ticket", hand: string[] = [], over: Partial<Battle> = {}, perks = {}) => {
  const { s } = newBattle(enemy, STARTER.slice(), 30, 7, perks);
  s.hand = hand.map((id, i) => ({ uid: 100 + i, id }));
  return Object.assign(s, over);
};
const P = (s: Battle, i = 0) => act(s, { t: "play", uid: s.hand[i].uid }).s;
const R = (s: Battle, i = 0) => act(s, { t: "record", uid: s.hand[i].uid }).s;
const E = (s: Battle) => act(s, { t: "end" }).s;

test("twelve distinct designs, each unique", () => {
  assert.equal(CARDS.length, 12); assert.equal(new Set(CARDS.map((c) => c.id)).size, 12);
  assert.equal(new Set(CARDS.map((c) => c.playText + c.tapeText)).size, 12);
  assert.equal(new Set([...STARTER, ...POOL]).size, 12);
});
test("same seed, same fight; act is pure", () => {
  const a = newBattle("choir", STARTER, 30, 42).s, b = newBattle("choir", STARTER, 30, 42).s;
  assert.deepEqual(a, b); const before = structuredClone(a); P(a); assert.deepEqual(a, before);
});
test("draw 5, reshuffle discard when empty, card count conserved", () => {
  let s = newBattle("conductor", STARTER, 30, 3).s; assert.equal(s.hand.length, 5);
  for (let i = 0; i < 2 && !s.result; i++) s = E(s);
  const n = s.draw.length + s.hand.length + s.discard.length + s.gone.length; assert.equal(n, STARTER.length); assert.ok(s.hand.length >= 5);
});
test("full hand stops drawing", () => {
  const s = mk("ticket", ["patch", ...Array(7).fill("hold")]);
  const a = P(s); assert.equal(a.hand.length, 8); const b = act(mk("ticket", Array(8).fill("tone")), { t: "play", uid: 100 }).s; assert.equal(b.hand.length, 8);
});
test("record: leaves hand, costs moves, adds hiss, acts next turn before the draw", () => {
  let s = R(mk("ticket", ["isolate"])); assert.equal(s.moves, 2); assert.equal(s.hiss, 1); assert.equal(s.signal, 36); assert.equal(s.hand.length, 0);
  s = E(s); assert.equal(s.signal, 26); assert.equal(s.tape, null); assert.equal(s.hiss, 1);
});
test("one tape at a time; eject returns card, not moves or hiss", () => {
  let s = R(mk("ticket", ["hold", "hold"])); assert.match(illegal(s, { t: "record", uid: s.hand[0].uid })!, /already/);
  s = act(s, { t: "eject" }).s; assert.equal(s.hand.length, 2); assert.equal(s.moves, 2); assert.equal(s.hiss, 1); assert.equal(s.tape, null);
});
test("listen: empty machine cools and draws one more", () => {
  const s = E(mk("ticket", ["hold", "hold"], { hiss: 2 })); assert.equal(s.hiss, 1); assert.equal(s.hand.length, 6);
});
test("howl: third recording costs steps, clears hiss, still records", () => {
  const s = R(mk("ticket", ["hold"], { hiss: 2 })); assert.equal(s.steps, 30 - RULES.howlSteps); assert.equal(s.hiss, 0); assert.ok(s.tape);
});
test("a howl can lose the fight before the tape matters", () => {
  const s = R(mk("ticket", ["isolate"], { hiss: 2, steps: 4, signal: 1 })); assert.equal(s.result, "lose");
});
test("lethal playback wins at once and later effects do not run", () => {
  const s = E(R(mk("ticket", ["isolate"], { signal: 10, steps: 30 }))); assert.equal(s.result, "win"); assert.equal(s.signal, 0);
});
test("enemy call resolves before next turn's tape: death beats a lethal tape", () => {
  const s = E(R(mk("ticket", ["isolate"], { signal: 1, steps: 3 }))); assert.equal(s.result, "lose");
});
test("reflect cuts only what was held, after the call", () => {
  let s = E(R(mk("ticket", ["clear"]))); assert.equal(s.brace, 4); assert.equal(s.reflect, true);
  s = E(s); assert.equal(s.signal, 36 - 4);
});
test("cross-talk tape equals the whole call it lands on", () => {
  const s = E(R(mk("hound", ["cross"], { turn: 2 }))); assert.equal(s.signal, 50 - 19);
});
test("dead air silences one call, not all", () => {
  const s = mk("conductor", [], { silence: 1 }); assert.deepEqual(resolveCalls(s).after.sort(), [0, 4]);
});
test("splice: return and copy", () => {
  let s = P(mk("ticket", ["isolate", "splice"])); s = P(s); assert.deepEqual(s.hand.map((c) => c.id), ["isolate"]);
  let r = R(P(mk("ticket", ["isolate", "splice"]))); r = E(r); assert.equal(r.signal, 36 - 6 - 10);
  assert.ok(illegal(mk("ticket", ["splice"]), { t: "play", uid: 100 }));
});
test("choir: loaded machine adds a voice this cycle, empty removes one, floor 2", () => {
  assert.equal(resolveCalls(mk("choir")).calls.length, 2);
  assert.equal(resolveCalls(R(mk("choir", ["hold"]))).calls.length, 4);
  assert.equal(E(E(mk("choir"))).voices, 2);
});
test("hound lunge: played brace halves, taped brace is full", () => {
  assert.equal(resolveCalls(mk("hound", [], { turn: 3, brace: 10, tapeBrace: 0 })).brace, 5);
  assert.equal(resolveCalls(mk("hound", [], { turn: 3, brace: 16, tapeBrace: 10 })).brace, 13);
});
test("conductor repeats last PLAYED card only", () => {
  assert.deepEqual(callsFor(P(mk("conductor", ["isolate"]))), [4, 4, 5]);
  assert.deepEqual(callsFor(R(P(mk("conductor", ["patch", "isolate"], {}))) ).slice(0, 2), [4, 4]);
  assert.equal(callsFor(R(mk("conductor", ["isolate"]))).length, 2);
  const s = E(P(mk("conductor", ["hold"], { signal: 60 }))); assert.equal(s.signal, 65);
});
test("perks: exchange, crossing, share, keep", () => {
  assert.equal(newBattle("conductor", STARTER, 30, 1, { exchange: true }).s.signal, 76);
  assert.deepEqual(callsFor(mk("conductor", [], { turn: 4 }, { crossing: true })), [16]);
  assert.deepEqual(callsFor(mk("conductor", [], { turn: 2 }, { share: true })), [6]);
  assert.deepEqual(callsFor(mk("conductor", [], { turn: 6 }, { share: true })), [12]);
  assert.equal(newBattle("conductor", STARTER, 30, 1, { keep: true }).s.silence, 1);
});
test("serialise mid-fight and continue identically", () => {
  let a = R(newBattle("hound", STARTER, 30, 11).s); let b = JSON.parse(JSON.stringify(a)); assert.deepEqual(E(E(a)), E(E(b)));
});
test("finished fights accept nothing", () => {
  const s = mk("ticket", ["isolate"], { result: "win" }); assert.throws(() => P(s)); assert.throws(() => E(s));
});
test("rewards: three distinct; every pool design reachable", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 200; i++) { const o = rewardOptions(i, 1, STARTER); assert.equal(new Set(o).size, 3); o.forEach((c) => seen.add(c)); }
  assert.equal(seen.size, POOL.length);
});
