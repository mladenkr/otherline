import { h, $, sleep, pushKeys, quiet, modal } from "./dom.ts"; import { art, preload } from "./art.ts"; import { cardEl } from "./card.ts";
import { act, illegal, resolveCalls, callsFor, intentAt, hissCost, voicesAfter, CARD, ENEMY, RULES, type Battle, type Action, type Ev } from "../engine/combat.ts";
import { settings } from "../state.ts"; import { sfx } from "../audio/audio.ts"; import { openMenu } from "./menus.ts";
export interface Forecast { moves: [number, number]; signal: [number, number]; steps: [number, number]; hiss: [number, number]; howl: boolean; nowLoss: [number, number]; nextLoss: [number | null, number | null]; draws: number; wins: boolean; loses: boolean; tapeWins: boolean }
/** Everything here comes from running act() on a copy. Only draw order is unknown, and it is reported as such. */
export function forecast(s: Battle, a: Action): Forecast {
  const look = (x: Battle) => { if (x.result) return { now: 0, next: 0 as number | null, win: false }; const now = resolveCalls(x).lost, e = act(x, { t: "end" }).s; return { now, next: e.result ? null : resolveCalls(e).lost, win: e.result === "win" }; };
  const b = look(s), { s: n, ev } = act(s, a), f = look(n);
  return { moves: [s.moves, n.moves], signal: [s.signal, n.signal], steps: [s.steps, n.steps], hiss: [s.hiss, n.hiss], howl: ev.some((e) => e.e === "howl"), nowLoss: [b.now, f.now], nextLoss: [b.next, f.next], draws: ev.filter((e) => e.e === "draw").length, wins: n.result === "win", loses: n.result === "lose", tapeWins: f.win };
}
const neg = (n: number) => String(n);
const HINT = ["NOW lands when you end the turn. NEXT is the one after it. Pick a card: PLAY answers NOW. RECORD answers NEXT, and hits harder.",
  "A PUNCH is coming NEXT. Anything you record this turn will land on it.", "Leave the machine empty and it cools, and you draw one more card. Saying nothing is a move too."];
export function runBattle(start: Battle, commit: (s: Battle, ev: Ev[]) => void): { done: Promise<Battle>; kill: () => void } {
  let s = start, sel: number | null = null, busy = false, dead = false, armed = false; let finish!: (b: Battle) => void; const done = new Promise<Battle>((r) => (finish = r));
  const def = ENEMY[s.enemy], ui = $("#ui"); void preload("rei_play", "rei_record", "rei_shock", "rei_determined", "rei_tired", "enemy_" + s.enemy);
  const root = h("div", { cls: "battle " + s.enemy }); ui.replaceChildren(root); const live = h("div", { cls: "sr", "aria-live": "polite" }); 
  const off = pushKeys((e) => key(e)); let pose = "determined";
  const face = () => (s.steps <= 8 ? "tired" : "determined");
  function key(e: KeyboardEvent): boolean {
    if (busy) return e.key === "Enter" || e.key === " "; const k = e.key.toLowerCase();
    if (/^[1-8]$/.test(k)) { const c = s.hand[+k - 1]; if (c) pick(c.uid); return true; }
    if (k === "p" && sel != null) { go({ t: "play", uid: sel }); return true; } if (k === "r" && sel != null) { go({ t: "record", uid: sel }); return true; }
    if (k === "e") { go({ t: "eject" }); return true; } if (k === "t") { end(); return true; } if (k === "d") { piles(); return true; }
    if (k === "escape") { if (sel != null) { sel = null; armed = false; sfx("tick"); draw(); } else openMenu(); return true; }
    if ((k === "arrowleft" || k === "arrowright") && s.hand.length) { const i = s.hand.findIndex((c) => c.uid === sel), n = s.hand.length; pick(s.hand[i < 0 ? 0 : (i + (k === "arrowright" ? 1 : -1) + n) % n].uid, true); return true; }
    return false;
  }
  function pick(uid: number, stay = false) { armed = false; sel = sel === uid && !stay ? null : uid; sfx("tick"); draw(); if (sel != null) root.querySelector<HTMLElement>(`.card[data-uid="${sel}"]`)?.focus({ preventScroll: true }); }
  function piles() { const list = (t: string, a: { id: string }[]) => h("div", { cls: "pile" }, h("h3", {}, `${t} · ${a.length}`), h("div", { cls: "minis" }, a.map((c) => c.id).sort().map((id) => cardEl(id, { tag: "div" })))); modal("Your deck", [list("Still to draw (order unknown)", s.draw), list("Discarded", s.discard), s.gone.length ? list("Used up", s.gone) : null], { cls: "wide" }); }
  function end() { const r = resolveCalls(s); if (r.lost >= s.steps && !armed) { armed = true; sfx("bad"); draw(); return; } go({ t: "end" }); }
  async function go(a: Action) {
    if (busy || dead) return; const why = illegal(s, a); if (why) { sfx("bad"); say(why); return; }
    if (a.t === "record" && forecast(s, a).loses && !armed) { armed = true; sfx("bad"); say("That Howl would take your last steps. Press RECORD again if you mean it."); return; }
    busy = true; root.classList.add("busy"); armed = false; const prev = s, r = act(s, a); s = r.s; sel = null; commit(s, r.ev); // saved before a single frame is drawn
    await animate(prev, r.ev); if (dead) return; busy = false; root.classList.toggle("busy", !!s.result); quiet(120); draw();
    if (s.result) { sfx(s.result); busy = true; await sleep(settings.still ? 500 : 1100); if (!dead) { off(); finish(s); } }
  }
  const say = (t: string) => { const m = root.querySelector(".msg"); if (m) m.textContent = t; live.textContent = t; };
  function float(where: string, t: string, cls = "") { const p = root.querySelector(where); if (!p) return; const f = h("b", { cls: "float " + cls }, t); p.append(f); setTimeout(() => f.remove(), 1200); }
  async function animate(prev: Battle, ev: Ev[]) {
    const v: Battle = structuredClone(prev), beat = (ms: number) => sleep(settings.still ? Math.min(ms, 220) : ms); const id = (x: string) => CARD[x]?.name ?? "Haru's warning"; let mode: "play" | "tape" = "play";
    const sig = () => bars(v); 
    for (const e of ev) { if (dead) return; const n = e.n as number; switch (e.e) {
      case "play": pose = "play"; sfx("play"); draw(v, prev); root.querySelector(`.card[data-uid="${e.uid}"]`)?.classList.add("toNow"); say(`${id(e.id as string)}: now.`); await beat(260); break;
      case "record": pose = "record"; sfx("record"); draw(v, prev); root.querySelector(`.card[data-uid="${e.uid}"]`)?.classList.add("toTape"); say(`${id(e.id as string)}: on the tape, for next turn.`); await beat(360); break;
      case "eject": sfx("eject"); say("Tape out. Card back in hand."); await beat(200); break;
      case "howl": v.steps -= n; pose = "shock"; sfx("howl"); root.classList.add("howling"); float(".steps", `-${n}`, "bad"); sig(); say("The machine HOWLS."); await beat(620); root.classList.remove("howling"); break;
      case "cut": v.signal = Math.max(0, v.signal - n); sfx("cut"); hitEnemy(); float(".foe", `-${n}`, mode === "tape" ? "tape" : "good"); sig(); await beat(330); break;
      case "brace": sfx("brace"); float(".hero", `Brace +${n}`, "good"); await beat(200); break;
      case "jam": sfx("jam"); float(".lane.now", `each -${n}`, "good"); await beat(240); break;
      case "silence": sfx("jam"); float(".lane.now", "one call silenced", "good"); await beat(300); break;
      case "steps": v.steps += n; float(".steps", `+${n}`, "good"); sig(); await beat(240); break;
      case "listen": say("The machine is empty. It listens."); await beat(160); break;
      case "voices": float(".foe", n > 0 ? "A voice joins in" : "A voice drops out", n > 0 ? "bad" : "good"); await beat(420); break;
      case "enemy": { const calls = e.after as number[]; root.querySelector(".foe")?.classList.add("act"); say(`${def.name}: ${intentAt(prev, prev.turn).name}.`); for (let i = 0; i < calls.length; i++) { sfx(prev.enemy === "conductor" ? "bell1" : "tick"); await beat(calls.length > 3 ? 110 : 170); } break; }
      case "pull": v.steps = Math.max(0, v.steps - (e.lost as number)); if (e.lost) { pose = "shock"; sfx("pull"); root.classList.add("pulled"); float(".steps", `-${e.lost} steps`, "bad"); } else { sfx("held"); float(".hero", "Held", "good"); } sig(); await beat(520); root.classList.remove("pulled"); root.querySelector(".foe")?.classList.remove("act"); break;
      case "regain": v.signal += n; float(".foe", `He repeats you: +${n}`, "bad"); sig(); await beat(420); break;
      case "playback": mode = "tape"; sfx("playback"); root.querySelector(".deckbox")?.classList.add("playing"); say(`Playback: ${e.label}.`); await beat(480); break;
      case "turn": mode = "play"; pose = face(); break;
    } }
  }
  function hitEnemy() { const f = root.querySelector(".foe"); f?.classList.remove("hit"); void (f as HTMLElement)?.offsetWidth; f?.classList.add("hit"); setHero(); }
  const setHero = () => { const i = root.querySelector<HTMLImageElement>(".hero img"); if (i) i.src = art("rei_" + pose); };
  function bars(v: Battle) { setHero(); const a = root.querySelector<HTMLElement>(".sig u"), b = root.querySelector(".sig b"), c = root.querySelector(".steps b"); if (a) a.style.width = `${(100 * v.signal) / v.maxSignal}%`; if (b) b.textContent = String(v.signal); if (c) c.textContent = String(v.steps); root.querySelectorAll(".tiles i").forEach((t, i) => t.classList.toggle("on", i < v.steps)); }
  function callStr(c: number[]) { const all = c.every((x) => x === c[0]); return !c.length ? "silence" : all && c.length > 1 ? `${c[0]} × ${c.length}` : c.join(" + "); }
  function lane(kind: "now" | "next", x: Battle, f: Forecast | null, mode: "play" | "record" | null) {
    const t = kind === "now" ? x.turn : x.turn + 1, i = intentAt(x, t); let calls: number[], loss: number;
    if (kind === "now") { const r = resolveCalls(x); calls = r.calls; loss = r.lost; } else { calls = callsFor(x, t, Math.max(x.enemy === "choir" ? ENEMY.choir.minVoices! : 0, voicesAfter(x)), false); loss = calls.reduce((a, b) => a + b, 0); }
    const big = i.lunge || /PUNCH|CHORUS|ABOARD/.test(i.name), ring = x.enemy === "conductor" ? ((t - 1) % 4) + 1 : 0;
    const parts = kind === "now" ? [x.brace ? `Brace ${resolveCalls(x).brace}${i.lunge && x.brace > x.tapeBrace ? " (halved)" : ""}` : "", x.jam ? `each -${x.jam}` : "", x.silence ? "1 silenced" : "", x.reflect ? "held Brace cuts" : ""].filter(Boolean).join(" · ") : x.tape ? `Tape: ${x.tape.label}` : "";
    return h("div", { cls: `lane ${kind}${big ? " big" : ""}${mode === (kind === "now" ? "play" : "record") ? " aim" : ""}` }, h("span", { cls: "tag" }, kind === "now" ? "NOW" : "NEXT"), ring ? h("span", { cls: "rings", "aria-label": `Bell ${ring} of 4` }, [1, 2, 3, 4].map((r) => h("i", { cls: r <= ring ? "on" : "" }))) : null,
      h("strong", {}, i.name), h("span", { cls: "num" }, callStr(calls)), h("span", { cls: "fx" }, parts || (kind === "now" ? "Nothing in its way" : "No tape loaded")), kind === "now" ? h("span", { cls: "out" + (loss ? " bad" : "") }, loss ? `End now: -${loss} steps` : "End now: you hold") : null);
  }
  function row(label: string, a: number | string, b: number | string, bad = false) { return h("li", { cls: a === b ? "same" : bad ? "bad" : "good" }, h("span", {}, label), h("b", {}, a === b ? String(a) : `${a} → ${b}`)); }
  function pv(uid: number, t: "play" | "record") {
    const a: Action = { t, uid }, why = illegal(s, a), c = s.hand.find((x) => x.uid === uid)!, d = CARD[c.id];
    const go1 = h("button", { cls: `key act ${t === "play" ? "orange" : "black"}`, disabled: !!why, onclick: () => go(a), "data-act": t }, t === "play" ? "PLAY" : "RECORD", h("kbd", {}, t === "play" ? "P" : "R"));
    if (why) return h("div", { cls: "pv " + t }, go1, h("p", { cls: "why" }, why)); const f = forecast(s, a), hc = hissCost(s, c.id);
    const next = (x: number | null) => (x == null ? "–" : neg(x));
    return h("div", { cls: "pv " + t }, go1, h("p", { cls: "eff" }, t === "play" ? d.playText : d.tapeText), h("ul", {}, row("Moves", f.moves[0], f.moves[1], f.moves[1] < f.moves[0]),
      t === "play" ? row("Signal", f.signal[0], f.signal[1]) : row("Hiss", f.hiss[0], f.howl ? "HOWL" : f.hiss[1], hc.howl || f.hiss[1] > f.hiss[0]), f.steps[0] !== f.steps[1] ? row("Steps", f.steps[0], f.steps[1], f.steps[1] < f.steps[0]) : null,
      row("Steps lost NOW", neg(f.nowLoss[0]), neg(f.nowLoss[1]), f.nowLoss[1] > f.nowLoss[0]), t === "record" && (f.nextLoss[1] != null || f.tapeWins) ? row("Steps lost NEXT", next(f.nextLoss[0]), f.tapeWins ? "you win" : next(f.nextLoss[1]), (f.nextLoss[1] ?? 0) > (f.nextLoss[0] ?? 0)) : null),
      h("p", { cls: "note" }, f.wins ? "This ends it." : f.howl ? `Howl: -${RULES.howlSteps} steps now, hiss cleared.` : f.draws ? `Draws ${f.draws}. Which card is unknown.` : t === "record" ? "Before any other cards you play." : ""));
  }
  function draw(x: Battle = s, handOf: Battle = s) {
    const rep = def.repeat && x.last ? (CARD[x.last].kind === "cut" ? `an extra call of ${def.repeat}` : CARD[x.last].kind === "brace" ? `he regains ${def.repeat} signal` : "nothing useful") : null, sc = sel != null ? handOf.hand.find((c) => c.uid === sel) : null; pose = pose === "play" || pose === "record" || pose === "shock" ? (busy ? pose : face()) : face();
    const lost = x.result ? 0 : resolveCalls(x).lost, fatal = lost >= x.steps; const hint = x.enemy === "ticket" && x.turn <= 3 ? HINT[x.turn - 1] : "";
    root.replaceChildren(
      h("div", { cls: "hero" }, h("img", { src: art("rei_" + pose), alt: "Rei" })), h("div", { cls: "foe " + x.enemy }, h("img", { src: art("enemy_" + x.enemy), alt: def.name })),
      h("div", { cls: "plate" }, h("h2", {}, def.name), h("div", { cls: "sig", "aria-label": `Signal ${x.signal} of ${x.maxSignal}` }, h("span", {}, "SIGNAL"), h("div", { cls: "bar" }, h("u", { style: `width:${(100 * x.signal) / x.maxSignal}%` })), h("b", {}, String(x.signal))), h("p", {}, def.rule), x.enemy === "choir" ? h("p", { cls: "live" }, `Voices ${x.voices}. As things stand it sings with ${voicesAfter(x)}.`) : null, rep ? h("p", { cls: "live" }, `He will repeat ${CARD[x.last!].name}: ${rep}.`) : null),
      h("div", { cls: "lanes" }, x.result ? [] : [lane("now", x, null, sc ? "play" : null), lane("next", x, null, sc ? "record" : null)]),
      h("div", { cls: "mid" }, sc && !busy ? h("div", { cls: "pvs" }, pv(sc.uid, "play"), pv(sc.uid, "record")) : h("div", { cls: "hintbox" }, hint ? h("p", { cls: "hint" }, hint) : null, h("p", { cls: "msg" }, hint ? "" : "Pick a card."))),
      h("div", { cls: "deckbox" + (x.tape ? " loaded" : "") }, h("span", { cls: "brand" }, "KASANE"), h("div", { cls: "win" }, h("i", { cls: "reel" }), h("em", {}, x.tape ? x.tape.label : "empty"), h("i", { cls: "reel" })), h("div", { cls: "hiss", "aria-label": `Hiss ${x.hiss} of ${RULES.hissMax}` }, h("span", {}, "HISS"), Array.from({ length: RULES.hissMax }, (_, i) => h("i", { cls: i < x.hiss ? "on" : "" })), h("small", {}, x.hiss >= RULES.hissMax ? "next one howls" : "")), h("button", { cls: "key small", disabled: !!illegal(x, { t: "eject" }), onclick: () => go({ t: "eject" }), title: "Card returns to hand. Moves and hiss are not refunded." }, "EJECT", h("kbd", {}, "E"))),
      h("div", { cls: "steps", "aria-label": `${x.steps} steps from the edge` }, h("div", { cls: "tiles" }, Array.from({ length: x.maxSteps }, (_, i) => h("i", { cls: i < x.steps ? "on" : "" }))), h("p", {}, h("b", {}, String(x.steps)), " steps from the edge")),
      h("div", { cls: "hand n" + handOf.hand.length, role: "group", "aria-label": "Hand" }, handOf.hand.map((c, i) => { const why = illegal(handOf, { t: "play", uid: c.uid }) && illegal(handOf, { t: "record", uid: c.uid }); const e = cardEl(c.id, { idx: i + 1, why, onclick: () => { if (!busy) pick(c.uid); } }); e.dataset.uid = String(c.uid); e.classList.toggle("sel", c.uid === sel); e.setAttribute("aria-pressed", String(c.uid === sel)); return e; })),
      h("div", { cls: "side" }, h("div", { cls: "moves", "aria-label": `${x.moves} moves left` }, h("span", {}, "MOVES"), h("b", {}, String(x.moves))), h("button", { cls: "key end" + (fatal ? " danger" : ""), disabled: busy, onclick: () => end(), "data-act": "end" }, armed && fatal ? "SURE?" : "END TURN", h("small", {}, fatal ? "you go over the edge" : x.tape ? "tape loaded" : "machine listens"), h("kbd", {}, "T")), h("button", { cls: "key small", onclick: () => piles() }, `DECK ${x.draw.length} / ${x.discard.length}`, h("kbd", {}, "D"))), live);
  }
  quiet(500); draw(); if (s.result) { off(); setTimeout(() => finish(s)); }
  return { done, kill: () => { dead = true; off(); } };
}
