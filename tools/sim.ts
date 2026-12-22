import { CARD, newBattle, rewardOptions, STARTER, RULES, ENCOUNTERS, type EnemyId } from "../src/engine/combat.ts";
import { fight, STRATEGIES, type Strategy } from "../src/engine/bot.ts";
import { hash } from "../src/engine/rng.ts";
import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";

const PREF: Record<string, string[]> = {
  redline: ["loop", "splice", "cross", "coin", "deadair", "ground", "clear"],
  quiet: ["clear", "ground", "deadair", "cross", "coin", "splice", "loop"],
};
type Row = { turns: number; lost: number; rec: number; skip: number; howl: number; listen: number; win: boolean; rep: number };
export function run(seed: number, route: "choir" | "hound", strat: Strategy, build: string) {
  const deck = STARTER.slice(); const rows: Record<string, Row> = {}; const picks: string[] = [];
  let steps: number = RULES.steps;
  const go = (e: EnemyId, perks = {}) => {
    let rep = 0; const b = fight(newBattle(e, deck, steps, seed, perks).s, strat, (a, x) => { if (a.t === "end" && x.last && CARD[x.last].kind !== "other") rep++; });
    rows[e] = { turns: b.turn, lost: b.stats.lost + b.stats.howls * RULES.howlSteps, rec: b.stats.recorded, skip: b.stats.skippedRec, howl: b.stats.howls, listen: b.stats.listens, win: b.result === "win", rep };
    steps = b.steps; return b.result === "win";
  };
  const pick = (slot: number) => {
    const o = rewardOptions(seed, slot, deck);
    const c = PREF[build] ? PREF[build].find((x) => o.includes(x))! : o[hash(seed, "pick", slot) % 3];
    deck.push(c); picks.push(c);
  };
  const rest = (n: number) => (steps = Math.min(RULES.steps, steps + n));
  if (!go("ticket")) return { rows, picks, died: "ticket" };
  rest(ENCOUNTERS.recover.ticket); pick(1);
  if (!go(route)) return { rows, picks, died: route };
  rest(ENCOUNTERS.recover[route]); pick(2);
  if (steps < 24) rest(ENCOUNTERS.booth.sitSteps); else deck.splice(deck.indexOf("isolate"), 1);
  const share = hash(seed, "share") % 2 === 0;
  return { rows, picks, died: go("conductor", { share, keep: !share, exchange: route === "choir", crossing: route === "hound" }) ? null : "conductor" };
}
if (isMainThread) {
  const N = Number(process.argv[2] ?? 200);
  const builds = (process.argv[3] ?? "random").split(",");
  const jobs = STRATEGIES.flatMap((s) => (["choir", "hound"] as const).flatMap((r) => builds.map((b) => ({ s, r, b, N }))));
  const CH = Math.min(8, Math.ceil(N / 50)); const parts = jobs.flatMap((j) => Array.from({ length: CH }, (_, c) => ({ ...j, from: Math.floor(N * c / CH), to: Math.floor(N * (c + 1) / CH) })));
  const res: any[] = []; let i = 0;
  const q = (a: number[], p: number) => a.length ? a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) * p)] : 0;
  const mean = (a: number[]) => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : "-";
  await Promise.all(Array.from({ length: Number(process.env.SIM_WORKERS ?? 11) }, async () => {
    while (i < parts.length) {
      const j = parts[i++];
      res.push(await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: j }); w.on("message", ok); w.on("error", no); }));
    }
  }));
  console.log(`seeds per cell: ${N}`);
  for (const j of jobs) {
    const r = res.filter((x) => x.j.s === j.s && x.j.r === j.r && x.j.b === j.b).flatMap((x) => x.out);
    const won = r.filter((x: any) => !x.died).length;
    console.log(`\n${j.s} / ${j.r} / ${j.b}: chapter clear ${(100 * won / N).toFixed(1)}%  first-loss ` + ["ticket", j.r, "conductor"].map((e) => `${e} ${r.filter((x: any) => x.died === e).length}`).join(", "));
    for (const e of ["ticket", j.r, "conductor"]) {
      const a = r.map((x: any) => x.rows[e]).filter(Boolean);
      const t = a.map((x: Row) => x.turns);
      console.log(`   ${e.padEnd(9)} turns ${q(t, .5)} (p10 ${q(t, .1)}, p90 ${q(t, .9)})  steps lost ${mean(a.map((x: Row) => x.lost))}  rec ${mean(a.map((x: Row) => x.rec))}  skipped-rec ${mean(a.map((x: Row) => x.skip))}  howls ${mean(a.map((x: Row) => x.howl))}${e === "conductor" ? `  repeats ${mean(a.map((x: Row) => x.rep))}` : ""}`);
    }
    if (j.s === "aware") { const c: any = {}; r.forEach((x: any) => x.picks.forEach((p: string) => c[p] = (c[p] ?? 0) + 1)); console.log("   rewards taken", JSON.stringify(c)); }
  }
} else {
  const j = workerData; const out = [];
  for (let k = j.from; k < j.to; k++) out.push(run(1000 + k, j.r, j.s, j.b));
  parentPort!.postMessage({ j, out });
}
