/** Finds and measures reproducible positions where PLAY NOW, RECORD, or LEAVE EMPTY is clearly best.
 *  For one turn the player is restricted; afterwards every branch is played by the same forecast-aware bot. */
import { newBattle, act, STARTER, type Battle, type EnemyId } from "../src/engine/combat.ts";
import { plan, fight, type Strategy } from "../src/engine/bot.ts";
import { shuffle, hash } from "../src/engine/rng.ts";
export function measure(s0: Battle, first: Strategy, samples = 24) {
  let wins = 0, steps = 0, turns = 0;
  for (let k = 0; k < samples; k++) {
    let s = structuredClone(s0);
    [s.draw] = shuffle(s.draw.slice().sort((a, b) => a.uid - b.uid), hash("tactics", k)); s.rng = hash("t", k);
    const t = s.turn;
    while (!s.result && s.turn === t) s = act(s, plan(s, first)).s;
    if (!s.result) s = fight(s, "aware");
    if (s.result === "win") { wins++; steps += s.steps; } turns += s.turn;
  }
  return { win: wins / samples, steps: wins ? +(steps / samples).toFixed(1) : 0, turns: +(turns / samples).toFixed(1) };
}
export function reach(enemy: EnemyId, deck: string[], steps: number, seed: number, turn: number): Battle {
  let s = newBattle(enemy, deck, steps, seed).s;
  while (!s.result && s.turn < turn) s = act(s, plan(s, "aware")).s;
  return s;
}
if (process.argv[1].endsWith("tactics.ts")) {
  const [, , enemy, stepsArg, from, to] = process.argv;
  const deck = [...STARTER, ...(enemy === "conductor" ? ["cross", "deadair"] : enemy === "ticket" ? [] : ["cross"])];
  const rows: any[] = [];
  for (let seed = +from; seed < +to; seed++) for (let t = 1; t <= 6; t++) {
    const s = reach(enemy as EnemyId, deck, +stepsArg, seed, t);
    if (s.result || s.turn !== t) break;
    const n = measure(s, "norecord", 10), r = measure(s, "always", 10);
    rows.push({ enemy, seed, t, hand: s.hand.map((c) => c.id).join(" "), sig: s.signal, st: s.steps, h: s.hiss, n, r, d: n.win * 40 + n.steps - r.win * 40 - r.steps });
  }
  rows.sort((a, b) => a.d - b.d);
  for (const x of [...rows.slice(0, 3), ...rows.slice(-3)]) console.log(JSON.stringify(x));
}
