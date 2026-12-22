/** Strategies for balance runs. They use only information a player has: draw order is re-guessed before planning. */
import { act, illegal, callsFor, CARD, RULES, type Battle, type Action } from "./combat.ts";
import { shuffle, hash } from "./rng.ts";

export type Strategy = "offense" | "norecord" | "always" | "aware";
export const STRATEGIES: Strategy[] = ["offense", "norecord", "always", "aware"];

function guess(s: Battle): Battle {
  const g = structuredClone(s);
  [g.draw] = shuffle(g.draw.slice().sort((a, b) => a.uid - b.uid), hash(s.seed, s.turn, s.seq, "guess"));
  g.rng = hash(s.rng, "guess");
  return g;
}
function key(s: Battle): string {
  const ids = (a: { id: string }[]) => a.map((c) => c.id).sort().join();
  return [s.moves, s.brace, s.jam, s.silence, s.hiss, s.signal, s.steps, s.bonusDraw, s.last && CARD[s.last].kind, s.last === null, s.tape?.label, ids(s.hand)].join("|");
}
/** Value of a position at the start of a turn. */
function value(s: Battle): number {
  if (s.result === "win") return 10000 + s.steps * 10;
  if (s.result === "lose") return -10000 - s.signal;
  const calls = callsFor(s, s.turn, Math.max(1, s.voices), false).map((c) => Math.max(0, c - s.jam)).sort((a, b) => b - a);
  const threat = calls.slice(s.silence).reduce((a, b) => a + b, 0);
  const open = Math.max(0, threat - s.brace - 6);
  return s.steps * 1.0 - s.signal * 0.95 - open * 0.75 + s.hand.length * 1.6 + s.moves * 2.2 - s.hiss * 0.8
    - (s.enemy === "choir" ? s.voices * 1.6 : 0) + (s.reflect ? 3 : 0);
}
export function plan(s: Battle, strat: Strategy, rnd = 0): Action {
  if (strat === "offense") {
    // Highest printed cut first, then braces, then anything. Never records. Ties: leftmost card.
    const legal = s.hand.filter((c) => !illegal(s, { t: "play", uid: c.uid }));
    const score = (id: string) => ({ cross: 13, isolate: 6, loop: 3 + 3 * s.hiss, clear: s.brace, coin: 20, patch: 19 } as Record<string, number>)[id] ?? 1;
    const best = legal.sort((a, b) => score(b.id) - score(a.id))[0];
    return best ? { t: "play", uid: best.uid } : { t: "end" };
  }
  const root = guess(s);
  let best = -Infinity, first: Action = { t: "end" };
  const seen = new Set<string>();
  let n = 0;
  // "always" must open every turn with a recording if any is affordable, then plays the rest as well as it can.
  const force = strat === "always" && !root.tape && root.hand.some((c) => !illegal(root, { t: "record", uid: c.uid }) && root.steps > RULES.howlSteps);
  const walk = (cur: Battle, head: Action | null) => {
    if (cur.result) { const v = value(cur); if (v > best) { best = v; first = head!; } return; }
    const k = key(cur);
    if (seen.has(k) || n++ > 1400) return;
    seen.add(k);
    if (!(force && !head)) {
      const v = value(act(cur, { t: "end" }).s);
      if (v > best) { best = v; first = head ?? { t: "end" }; }
    }
    const done = new Set<string>();
    for (const c of cur.hand) {
      if (done.has(c.id)) continue; done.add(c.id);
      const acts: Action[] = force && !head ? [] : [{ t: "play", uid: c.uid }];
      if (strat !== "norecord") acts.push({ t: "record", uid: c.uid });
      for (const a of acts) if (!illegal(cur, a)) walk(act(cur, a).s, head ?? a);
    }
  };
  walk(root, null);
  return first;
}
export function fight(s: Battle, strat: Strategy, log?: (a: Action, s: Battle) => void): Battle {
  let guard = 0;
  while (!s.result && guard++ < 400) {
    const a = plan(s, strat);
    log?.(a, s);
    s = act(s, a).s;
  }
  if (!s.result) throw new Error("fight did not finish");
  return s;
}
