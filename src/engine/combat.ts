/**
 * The one rules engine. The UI, previews, tests and simulations all call act().
 * act() never mutates its input; it returns a new state plus an ordered event log.
 */
import CARDS_JSON from "../../content/cards.json" with { type: "json" };
import ENC from "../../content/encounters.json" with { type: "json" };
import { shuffle, hash } from "./rng.ts";

export type CardId = string;
export type EnemyId = "ticket" | "choir" | "hound" | "conductor";
export type Op = [string, ...number[]];
export interface CardDef {
  id: CardId; name: string; cost: number; kind: "cut" | "brace" | "other";
  hiss?: number; useUp?: boolean; needsLast?: boolean;
  play: Op[]; tape: Op[]; playText: string; tapeText: string; flavour: string; art: string;
}
export interface Card { uid: number; id: CardId }
export interface Intent { id: string; name: string; hits: number | "voices"; n: number; lunge?: boolean }
export interface Perks { share?: boolean; keep?: boolean; exchange?: boolean; crossing?: boolean }
export interface Tape { card: Card | null; ops: Op[]; copyOf?: CardId; label: string }
export interface Battle {
  v: 1; enemy: EnemyId; seed: number; rng: number; turn: number; seq: number;
  steps: number; maxSteps: number; signal: number; maxSignal: number;
  moves: number; brace: number; tapeBrace: number; jam: number; silence: number; reflect: boolean;
  hiss: number; tape: Tape | null; last: CardId | null; voices: number;
  draw: Card[]; hand: Card[]; discard: Card[]; gone: Card[];
  bonusDraw: number; perks: Perks; result: null | "win" | "lose";
  stats: { played: number; recorded: number; howls: number; listens: number; ejects: number; skippedRec: number; lost: number };
}
export type Action =
  | { t: "play"; uid: number } | { t: "record"; uid: number } | { t: "eject" } | { t: "end" };
export interface Ev { e: string; [k: string]: unknown }

export const CARDS = CARDS_JSON as unknown as CardDef[];
export const CARD: Record<string, CardDef> = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const RULES = ENC.rules;
export const STARTER = ENC.starter;
export const POOL = ENC.rewardPool;
export const ENCOUNTERS = ENC;
type EnemyDef = { name: string; signal: number; rule: string; cycle: Intent[]; voices?: number; maxVoices?: number; minVoices?: number; repeat?: number };
export const ENEMY = ENC.enemies as unknown as Record<EnemyId, EnemyDef>;

export function newBattle(enemy: EnemyId, deck: CardId[], steps: number, seed: number, perks: Perks = {}): { s: Battle; ev: Ev[] } {
  const def = ENEMY[enemy];
  const cards = deck.map((id, i) => ({ uid: i + 1, id }));
  const [draw, rng] = shuffle(cards, hash(seed, enemy));
  let signal = def.signal;
  if (enemy === "conductor" && perks.exchange) signal -= 8;
  const s: Battle = {
    v: 1, enemy, seed, rng, turn: 0, seq: 0,
    steps, maxSteps: RULES.steps, signal, maxSignal: def.signal,
    moves: 0, brace: 0, tapeBrace: 0, jam: 0, silence: 0, reflect: false,
    hiss: 0, tape: null, last: null, voices: def.voices ?? 0,
    draw, hand: [], discard: [], gone: [], bonusDraw: 0, perks, result: null,
    stats: { played: 0, recorded: 0, howls: 0, listens: 0, ejects: 0, skippedRec: 0, lost: 0 },
  };
  if (enemy === "conductor" && perks.keep) s.tape = { card: null, ops: [["silence", 1]], label: "Haru's warning" };
  const ev: Ev[] = [];
  startTurn(s, ev);
  return { s, ev };
}

export function intentAt(s: Battle, turn: number): Intent {
  const c = ENEMY[s.enemy].cycle;
  const i = { ...c[(turn - 1) % c.length] };
  if (s.enemy === "conductor") {
    if (i.id === "tickets" && s.perks.share && turn <= c.length) i.n = Math.ceil(i.n / 2);
    if (i.id === "aboard" && s.perks.crossing) i.n -= 6;
  }
  return i;
}

/** Strengths of each call this cycle, before jamming, given the state as it stands. */
export function callsFor(s: Battle, turn = s.turn, voices = s.voices, withRepeat = true): number[] {
  const i = intentAt(s, turn);
  const hits = i.hits === "voices" ? voices : i.hits;
  const calls = Array<number>(hits).fill(i.n);
  const rep = ENEMY[s.enemy].repeat;
  if (withRepeat && rep && turn === s.turn && s.last && CARD[s.last].kind === "cut") calls.push(rep);
  return calls;
}

export function voicesAfter(s: Battle): number {
  if (s.enemy !== "choir") return s.voices;
  return s.tape ? Math.min(ENEMY.choir.maxVoices!, s.voices + 1) : Math.max(ENEMY.choir.minVoices!, s.voices - 1);
}

/** What the NOW call will do if the turn ended this instant. Pure. */
export function resolveCalls(s: Battle): { calls: number[]; after: number[]; blocked: number; lost: number; brace: number } {
  // The Choir counts voices as the turn ends, so the machine's state matters before it sings.
  const voices = voicesAfter(s);
  const calls = callsFor(s, s.turn, voices);
  const after = calls.map((c) => Math.max(0, c - s.jam));
  for (let k = 0; k < s.silence; k++) {
    let m = 0;
    after.forEach((c, i) => { if (c > after[m]) m = i; });
    if (after.length) after[m] = 0;
  }
  const lunge = intentAt(s, s.turn).lunge;
  const brace = lunge ? s.tapeBrace + Math.floor((s.brace - s.tapeBrace) / 2) : s.brace;
  const total = after.reduce((a, b) => a + b, 0);
  const blocked = Math.min(brace, total);
  return { calls, after, blocked, lost: total - blocked, brace };
}

function win(s: Battle, ev: Ev[]) { if (!s.result && s.signal <= 0) { s.signal = 0; s.result = "win"; ev.push({ e: "win" }); } }
function loseCheck(s: Battle, ev: Ev[]) { if (!s.result && s.steps <= 0) { s.steps = 0; s.result = "lose"; ev.push({ e: "lose" }); } }
function cut(s: Battle, n: number, ev: Ev[], src: string) {
  if (s.result || n <= 0) return;
  s.signal -= n; ev.push({ e: "cut", n, src }); win(s, ev);
}
function drawCards(s: Battle, n: number, ev: Ev[]) {
  for (let i = 0; i < n; i++) {
    if (s.hand.length >= RULES.handLimit) { ev.push({ e: "handFull" }); return; }
    if (!s.draw.length) {
      if (!s.discard.length) return;
      [s.draw, s.rng] = shuffle(s.discard, s.rng);
      s.discard = []; ev.push({ e: "reshuffle" });
    }
    const c = s.draw.pop()!;
    s.hand.push(c); ev.push({ e: "draw", uid: c.uid });
  }
}
function runOps(s: Battle, ops: Op[], ev: Ev[], src: "play" | "tape") {
  for (const [op, a = 0, b = 0] of ops) {
    if (s.result) return;
    switch (op) {
      case "cut": cut(s, a, ev, src); break;
      case "cutHiss": cut(s, a + b * s.hiss, ev, src); break;
      case "cutBrace": cut(s, s.brace, ev, src); break;
      case "cutCall": cut(s, callsFor(s, s.turn, s.voices, false).reduce((x, y) => x + y, 0), ev, src); break;
      case "brace": s.brace += a; if (src === "tape") s.tapeBrace += a; ev.push({ e: "brace", n: a, src }); break;
      case "bracePerCard": { const n = a * s.hand.length; s.brace += n; if (src === "tape") s.tapeBrace += n; ev.push({ e: "brace", n, src }); break; }
      case "jam": s.jam += a; ev.push({ e: "jam", n: a, src }); break;
      case "silence": s.silence += a; ev.push({ e: "silence", src }); break;
      case "reflect": s.reflect = true; ev.push({ e: "reflect", src }); break;
      case "steps": { const n = Math.min(a, s.maxSteps - s.steps); s.steps += n; ev.push({ e: "steps", n, src }); break; }
      case "moves": s.moves += a; ev.push({ e: "moves", n: a, src }); break;
      case "hiss": { const h = Math.max(0, s.hiss + a); if (h !== s.hiss) ev.push({ e: "hiss", n: h - s.hiss }); s.hiss = h; break; }
      case "draw": if (src === "tape") s.bonusDraw += a; else drawCards(s, a, ev); break;
      case "return": {
        const i = s.discard.findLastIndex((c) => c.id === s.last);
        if (i >= 0) { const [c] = s.discard.splice(i, 1); s.hand.push(c); ev.push({ e: "return", uid: c.uid }); }
        break;
      }
      default: throw new Error("unknown op " + op);
    }
  }
}
function startTurn(s: Battle, ev: Ev[]) {
  s.turn++; s.moves = RULES.moves; s.brace = s.tapeBrace = s.jam = s.silence = 0; s.reflect = false; s.last = null;
  ev.push({ e: "turn", n: s.turn });
  const t = s.tape;
  if (t) {
    s.tape = null;
    ev.push({ e: "playback", label: t.label, id: t.copyOf ?? t.card?.id ?? "warning" });
    if (t.card) (CARD[t.card.id].useUp ? s.gone : s.discard).push(t.card);
    runOps(s, t.ops, ev, "tape");
    if (s.result) return;
  }
  const extra = s.bonusDraw; s.bonusDraw = 0;
  drawCards(s, RULES.draw + extra, ev);
}

/** null when legal, otherwise a short reason a player can read. */
export function illegal(s: Battle, a: Action): string | null {
  if (s.result) return "The line is closed.";
  if (a.t === "end") return null;
  if (a.t === "eject") return s.tape ? (s.tape.card ? null : "That tape is not a card.") : "The machine is empty.";
  const c = s.hand.find((x) => x.uid === a.uid);
  if (!c) return "Not in hand.";
  const d = CARD[c.id];
  if (d.cost > s.moves) return `Needs ${d.cost} moves.`;
  if (d.needsLast && !s.last) return "Play another card first.";
  if (a.t === "play" && d.id === "splice" && !s.discard.some((x) => x.id === s.last)) return "That card is used up.";
  if (a.t === "record" && s.tape) return "A tape is already loaded. Eject it first.";
  return null;
}
export function hissCost(s: Battle, id: CardId): { add: number; howl: boolean } {
  const add = CARD[id].hiss ?? 1;
  return { add, howl: s.hiss + add > RULES.hissMax };
}

export function act(prev: Battle, a: Action): { s: Battle; ev: Ev[] } {
  const why = illegal(prev, a);
  if (why) throw new Error(why);
  const s: Battle = structuredClone(prev);
  const ev: Ev[] = [];
  s.seq++;
  if (a.t === "play") {
    const i = s.hand.findIndex((c) => c.uid === a.uid);
    const [c] = s.hand.splice(i, 1);
    const d = CARD[c.id];
    s.moves -= d.cost; s.stats.played++;
    ev.push({ e: "play", uid: c.uid, id: c.id });
    runOps(s, d.play, ev, "play");
    (d.useUp ? s.gone : s.discard).push(c);
    s.last = c.id;
  } else if (a.t === "record") {
    const i = s.hand.findIndex((c) => c.uid === a.uid);
    const [c] = s.hand.splice(i, 1);
    const d = CARD[c.id];
    s.moves -= d.cost; s.stats.recorded++;
    const h = hissCost(s, c.id);
    ev.push({ e: "record", uid: c.uid, id: c.id });
    if (h.howl) {
      s.hiss = RULES.howlReset; s.steps -= RULES.howlSteps; s.stats.howls++;
      ev.push({ e: "howl", n: RULES.howlSteps });
    } else if (h.add) { s.hiss += h.add; ev.push({ e: "hiss", n: h.add }); }
    const copy = d.id === "splice" ? s.last! : undefined;
    s.tape = { card: c, ops: copy ? copyOps(copy) : d.tape, copyOf: copy, label: copy ? `Splice: ${CARD[copy].name}` : d.name };
    loseCheck(s, ev);
  } else if (a.t === "eject") {
    s.hand.push(s.tape!.card!); ev.push({ e: "eject", uid: s.tape!.card!.uid });
    s.tape = null; s.stats.ejects++;
  } else {
    const canRec = !s.tape && s.hand.some((c) => !illegal(s, { t: "record", uid: c.uid }));
    if (canRec) s.stats.skippedRec++;
    if (!s.tape) {
      s.stats.listens++; s.bonusDraw++;
      if (s.hiss > 0) s.hiss--;
      ev.push({ e: "listen" });
    }
    const v = voicesAfter(s);
    if (v !== s.voices) ev.push({ e: "voices", n: v - s.voices });
    const r = resolveCalls(s);
    s.voices = v;
    ev.push({ e: "enemy", id: intentAt(s, s.turn).id, calls: r.calls, after: r.after });
    if (r.lost) { s.steps -= r.lost; s.stats.lost += r.lost; }
    ev.push({ e: "pull", blocked: r.blocked, lost: r.lost });
    loseCheck(s, ev);
    if (!s.result && s.reflect) cut(s, r.blocked, ev, "tape");
    const rep = ENEMY[s.enemy].repeat;
    if (!s.result && rep && s.last && CARD[s.last].kind === "brace") {
      const n = Math.min(rep, s.maxSignal - s.signal);
      s.signal += n; ev.push({ e: "regain", n });
    }
    s.discard.push(...s.hand); s.hand = [];
    if (!s.result) startTurn(s, ev);
  }
  return { s, ev };
}
function copyOps(id: CardId): Op[] { return CARD[id].id === "splice" ? [["draw", 1]] : CARD[id].tape; }

export function rewardOptions(seed: number, slot: number, deck: CardId[]): CardId[] {
  // Prefer designs the player does not own yet; always three distinct.
  const fresh = POOL.filter((c) => !deck.includes(c));
  const owned = POOL.filter((c) => deck.includes(c));
  const [a] = shuffle(fresh, hash(seed, "reward", slot));
  const [b] = shuffle(owned, hash(seed, "reward2", slot));
  return [...a, ...b].slice(0, 3);
}
