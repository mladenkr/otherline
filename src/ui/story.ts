import { h, $, sleep, pushKeys, walk, quiet, toast, modal } from "./dom.ts"; import { preload } from "./art.ts"; import * as sc from "./scene.ts"; import { cardEl } from "./card.ts"; import { runBattle } from "./battle.ts";
import type { Script, Node, Line, Item } from "../story/compile.ts"; import { parseLine } from "../story/compile.ts"; import { newBattle, rewardOptions, ENCOUNTERS, RULES, CARD, type EnemyId, type CardId } from "../engine/combat.ts";
import { settings, isRead, markRead, saveSlot, loadSlot, unlock, gallery, saveGallery, type Campaign } from "../state.ts"; import { music, sfx, ring4, murmur, RING_AT } from "../audio/audio.ts"; import { openMenu, openLog, title, ending } from "./menus.ts";
declare const __SCRIPT__: Script; export const SCRIPT = __SCRIPT__; void parseLine;
class Stop extends Error {}
export let C: Campaign | null = null; let run = 0; let killBattle: (() => void) | null = null, offKeys: (() => void) | null = null; let auto = false, skip = false; let advance: (() => void) | null = null, clockT = 0;
export const flags = () => ({ auto, skip });
export function stop() { run++; killBattle?.(); killBattle = null; offKeys?.(); offKeys = null; advance = null; auto = skip = false; }
const save = () => { const now = performance.now(); if (C) { C.playMs += Math.min(now - clockT, 60000); clockT = now; saveSlot("auto", C); } };
export async function play(c: Campaign) {
  stop(); const me = ++run; C = c; clockT = performance.now(); $("#ui").replaceChildren(); $("#screens").replaceChildren(); await sc.restore(c.stage); music(c.stage.music || "none");
  try { while (me === run) await step(c, me); } catch (e) { if (!(e instanceof Stop)) { console.error(e); toast("Something broke. Your autosave is safe."); } }
}
const alive = (me: number) => { if (me !== run) throw new Stop(); };
async function step(c: Campaign, me: number) {
  const n: Node | undefined = SCRIPT[c.scene][c.pc]; if (!n) throw new Error(`fell off ${c.scene}`);
  switch (n.t) {
    case "stage": await stage(c, n.op, n.arg, me); c.pc++; break;
    case "line": save(); await say(c, n, me); markRead(n.id); c.pc++; break;
    case "if": c.pc = c.flags[n.flag] === n.val ? c.pc + 1 : n.to; break;
    case "jmp": case "back": c.pc = n.to; break;
    case "goto": c.scene = n.scene; c.pc = 0; c.hub = []; save(); break;
    case "act": { save(); await buttons(me, [{ id: "go", label: n.label }], "act"); c.pc++; save(); break; }
    case "choice": { save(); if (n.prompt) panel(n.prompt); const p = await buttons(me, n.items, "choice"); c.flags[n.id] = p; if (n.prompt) c.log.push({ who: "N", ch: "", text: n.prompt.text }); c.log.push({ who: "", ch: "choice", text: n.items.find((i) => i.id === p)!.label }); c.pc++; save(); break; }
    case "hub": { save(); const left = n.items.filter((i) => !c.hub.includes(n.id + "." + i.id)), ready = n.need.every((x) => c.hub.includes(n.id + "." + x)); const opts: Item[] = [...left]; if (ready) opts.push({ id: "_exit", label: n.exit }); if (!opts.length) { c.pc = n.end; break; }
      const p = await buttons(me, opts, "hub"); if (p === "_exit") { c.pc = n.end; sc.evidence(c.stage.evidence = ""); } else { c.hub.push(n.id + "." + p); c.pc = n.items.find((i) => i.id === p)!.at!; } save(); break; }
    case "puzzle": { save(); if (n.prompt) panel(n.prompt); const left = n.items.filter((i) => !c.hub.includes(n.id + "." + i.id)); if (c.hub.includes(n.id + ".done")) { c.pc = n.end; break; }
      const p = await buttons(me, left, "puzzle " + n.id), it = n.items.find((i) => i.id === p)!; sfx(it.ok ? "cord" : "bad"); c.hub.push(n.id + "." + p); if (it.ok) c.hub.push(n.id + ".done"); c.pc = it.at!; save(); break; }
    case "battle": document.querySelectorAll(".chapter").forEach((e) => e.remove()); await battle(c, n.enemy as EnemyId, me); break;
    case "reward": await reward(c, n.slot, me); break;
    case "booth": await booth(c, me); break;
    case "finish": { if (!c.ended) { c.ended = true; gallery.runs.push({ ending: c.flags.ending, route: c.flags.route, disclose: c.flags.disclose, ms: c.playMs, turns: c.tally.turns, retries: c.retries, at: Date.now() }); unlock("endings", c.flags.ending); saveGallery(); save(); } run++; auto = skip = false; ending(c); throw new Stop(); }
  }
  alive(me);
}
async function stage(c: Campaign, op: string, arg: string, me: number) {
  const st = c.stage, fast = skip;
  switch (op) {
    case "bg": st.bg = arg; $("#ui").classList.add("hide"); await sc.setBg(arg, settings.still || fast); $("#ui").classList.remove("hide"); break;
    case "music": st.music = arg; music(arg); break;
    case "sfx": if (!fast) sfx(arg); break;
    case "wait": if (!fast && !settings.still) await sleep(+arg); break;
    case "cast": st.cast = sc.parseCast(arg); await preload(...Object.entries(st.cast).map(([w, v]) => `${w}_${v.ex}`)); sc.setCast(st); break;
    case "show": Object.assign(st.cast, sc.parseCast(arg)); sc.setCast(st); break;
    case "cg": st.cg = arg === "off" ? "" : arg; await sc.setCg(st.cg); $("#ui").classList.toggle("oncg", !!st.cg); if (st.cg) unlock("cg", st.cg); break;
    case "fx": st.fx = arg; sc.fx(arg); break;
    case "time": st.time = arg; sc.clock(arg); break;
    case "chapter": st.chapter = arg; if (!fast) { const e = h("div", { cls: "chapter" }, arg); $("#stage").append(e); setTimeout(() => e.remove(), 3400); } break;
    case "evidence": st.evidence = arg; sc.evidence(arg); break;
    case "set": { const [k, v] = arg.split("="); c.flags[k] = v; break; }
    case "ring4": { $("#ui").replaceChildren(); const e = h("div", { cls: "ringer", role: "status", "aria-label": "The phone rings four times" }, [0, 1, 2, 3].map(() => h("i"))); $("#stage").append(e); if (!fast) ring4(); RING_AT.forEach((t, i) => setTimeout(() => e.children[i]?.classList.add("on"), fast ? 0 : t)); await sleep(fast ? 100 : 3100); e.remove(); break; }
    default: throw new Error("stage op " + op);
  }
  alive(me);
}
let box: { name: HTMLElement; text: HTMLElement; root: HTMLElement; pick: HTMLElement } | null = null;
function panel(l: Line | null) {
  const ui = $("#ui");
  if (!box || !box.root.isConnected) {
    const k = (t: string, kb: string, f: () => void, id = "") => h("button", { cls: "key small " + id, tabindex: "-1", onclick: (e: Event) => { e.stopPropagation(); f(); } }, t, h("kbd", {}, kb));
    const name = h("div", { cls: "name" }), text = h("p", { cls: "text" }), pick = h("div", { cls: "pick" });
    const root = h("div", { cls: "talk", onclick: () => advance?.() }, h("div", { cls: "face" }, name, text, h("span", { cls: "more", "aria-hidden": "true" })), h("div", { cls: "keys" }, h("span", { cls: "brand" }, "KASANE"), h("div", { cls: "win" }, h("i", { cls: "reel" }), h("i", { cls: "reel" })), k("AUTO", "A", () => toggle("auto"), "auto"), k("SKIP", "S", () => toggle("skip"), "skip"), k("LOG", "L", () => C && openLog(C)), k("MENU", "Esc", () => openMenu())));
    ui.replaceChildren(pick, root); box = { name, text, root, pick };
  }
  box.pick.replaceChildren(); marks(); if (!l) return box;
  const who = sc.NAMES[l.who] ?? ""; box.name.textContent = who ? who + ({ radio: " · radio", tape: " · tape", line: " · phone", pa: " · loudspeaker" }[l.ch] ?? "") : ""; box.root.className = `talk w-${l.who} ${l.ch ? "remote c-" + l.ch : ""} ${l.who === "N" ? "inner" : ""}`; box.text.textContent = l.text;
  if (C && l.ex && !l.ch && sc.ACTOR[l.who] && C.stage.cast[sc.ACTOR[l.who]]) { C.stage.cast[sc.ACTOR[l.who]].ex = l.ex; sc.setCast(C.stage); }
  sc.speak(l.who, l.ch); sc.comm(l.who, l.ch, l.ex); return box;
}
const marks = () => { box?.root.querySelector(".auto")?.classList.toggle("lit", auto); box?.root.querySelector(".skip")?.classList.toggle("lit", skip); box?.root.classList.toggle("rolling", auto || skip); };
function toggle(w: "auto" | "skip") { sfx("key"); if (w === "auto") { auto = !auto; skip = false; } else { skip = !skip; auto = false; } marks(); wake?.(); }
let wake: (() => void) | null = null;
async function say(c: Campaign, l: Line, me: number) {
  const b = panel(l)!; if (l.ch === "line" || l.ch === "tape" || (l.ch === "pa" && l.who === "H")) if (!skip) murmur(l.text); c.log.push({ who: l.who, ch: l.ch, text: l.text }); if (c.log.length > 400) c.log.shift();
  let full = settings.textMs === 0 || settings.still; const chars = [...l.text]; const canSkip = () => skip && (settings.skipAll || isRead(l.id)); if (skip && !canSkip()) { skip = false; marks(); }
  await new Promise<void>((res) => {
    let i = 0, t = 0; const end = () => { clearTimeout(t); wake = null; advance = null; offKeys?.(); offKeys = null; res(); }; const show = () => { b.text.textContent = l.text; b.root.classList.add("full"); full = true; arm(); };
    const arm = () => { clearTimeout(t); if (me !== run) return end(); if (canSkip()) t = window.setTimeout(end, 40); else if (auto && !document.hidden) t = window.setTimeout(() => ($("#modals").childElementCount ? arm() : end()), settings.autoMs + l.text.length * 38); };
    const type = () => { if (me !== run) return end(); if (canSkip()) return show(); if (i >= chars.length) return show(); i += 1; b.text.replaceChildren(chars.slice(0, i).join(""), h("span", { cls: "ghost" }, chars.slice(i).join(""))); t = window.setTimeout(type, settings.textMs + (/[.,?!…]/.test(chars[i - 1]) ? settings.textMs * 5 : 0)); };
    advance = () => { if (skip) { skip = false; marks(); } if (!full) show(); else { sfx("tick"); end(); } }; wake = () => (full ? arm() : canSkip() ? show() : void 0); b.root.classList.remove("full");
    offKeys = pushKeys((e) => { const k = e.key.toLowerCase(); if (k === "enter" || k === " " || k === "arrowright") { if (!e.repeat) advance?.(); return true; } if (k === "a") return toggle("auto"), true; if (k === "s") return toggle("skip"), true; if (k === "l") return openLog(c), true; if (k === "escape") return openMenu(), true; });
    full ? show() : type();
  }); alive(me);
}
async function buttons(me: number, items: Item[], cls: string): Promise<string> {
  skip = false; const b = panel(null)!; b.root.classList.add("full"); quiet(300);
  const v = await new Promise<string>((res) => {
    const kids = items.map((it, i) => h("button", { cls: "opt", "data-id": it.id, onclick: () => { sfx("key"); offKeys?.(); offKeys = null; res(it.id); } }, h("kbd", {}, String(i + 1)), h("span", {}, it.label, it.note ? h("small", {}, it.note) : null)));
    b.pick.className = "pick " + cls; b.pick.replaceChildren(...kids); kids[0].focus({ preventScroll: true }); advance = null;
    offKeys = pushKeys((e) => { if (/^[1-9]$/.test(e.key)) { kids[+e.key - 1]?.click(); return true; } if (e.key === "Escape") return openMenu(), true; if (e.key.toLowerCase() === "l") return C && openLog(C), true; return walk(b.pick, e); });
  }); alive(me); b.pick.replaceChildren(); return v;
}
async function battle(c: Campaign, enemy: EnemyId, me: number) {
  if (!c.battle) { const seed = c.seed; c.entry = { deck: c.deck.slice(), steps: c.steps, seed, enemy }; c.battle = begin(c, enemy); save(); }
  sc.evidence(c.stage.evidence = ""); sc.comm("", "", ""); $("#cast").replaceChildren(); music(enemy); box = null; unlock("enemies", enemy); c.deck.forEach((d) => unlock("cards", d));
  const b = runBattle(c.battle, (s) => { c.battle = s; save(); }); killBattle = b.kill; const r = await b.done; killBattle = null; alive(me);
  c.tally.recorded += r.stats.recorded; c.tally.howls += r.stats.howls; c.tally.turns += r.turn;
  if (r.result === "win") { const heal = (ENCOUNTERS.recover as Record<string, number>)[enemy] ?? 0; c.steps = Math.min(RULES.steps, r.steps + heal); c.battle = null; c.entry = null; c.pc++; save(); $("#ui").replaceChildren(); sc.setCast(c.stage); music(c.stage.music); return; }
  await defeat(c, me);
}
function begin(c: Campaign, enemy: EnemyId, extra = 0) { const e = c.entry!, f = c.flags; return newBattle(enemy, e.deck, Math.min(RULES.steps, e.steps + extra), e.seed, { share: f.disclose === "share", keep: f.disclose === "keep", exchange: f.route === "exchange", crossing: f.route === "crossing" }).s; }
const FELL: Record<string, string> = { ticket: "The gate clicks shut behind two people. The platform is very quiet.", choir: "She steps into the shaft as if someone had held a door for her.", hound: "The bell starts again. There's nobody at the crossing to hear it.", conductor: "The doors close. It's warm inside. Status: arrived." };
async function defeat(c: Campaign, me: number) {
  music("none"); const en = c.entry!.enemy as EnemyId, prep = en === "conductor" ? loadSlot("prep") : null;
  const p = await new Promise<string>((res) => { const k = (id: string, t: string, n: string, cl = "") => h("button", { cls: "opt " + cl, "data-id": id, onclick: () => { sfx("key"); offKeys?.(); offKeys = null; res(id); } }, h("span", {}, t, h("small", {}, n)));
    const root = h("div", { cls: "defeat" }, h("div", { cls: "tapeend" }, h("i"), h("i")), h("h1", {}, "LINE LOST"), h("p", {}, FELL[en]), h("div", { cls: "opts" }, k("again", "Rewind to the start of this fight", "Same deck, same draws, same steps."), c.retries >= 1 ? k("steady", "Rewind, and steady yourself first", "The same fight with 8 more steps. No other penalty.") : null, prep && prep.seed === c.seed ? k("prep", "Go back to the booth", "Choose your preparation again.") : null, k("title", "Return to title", "Your autosave stays at this fight.")));
    $("#ui").replaceChildren(root); root.querySelector<HTMLElement>("button")!.focus(); offKeys = pushKeys((e) => walk(root, e)); });
  alive(me); if (p === "title") { c.battle = begin(c, en); c.retries++; save(); title(); throw new Stop(); }
  if (p === "prep") { prep!.retries = c.retries + 1; void play(prep!); throw new Stop(); }
  c.retries++; c.battle = begin(c, en, p === "steady" ? 8 : 0); save();
}
export function deckView(c: Campaign) { modal(`Your deck · ${c.deck.length} cards`, [h("div", { cls: "minis" }, c.deck.slice().sort().map((id) => cardEl(id, { tag: "div" })))], { cls: "wide" }); }
async function reward(c: Campaign, slot: number, me: number) {
  if (c.done.includes("reward." + slot)) { c.pc++; return; } save(); const o = rewardOptions(c.seed, slot, c.deck); o.forEach((x) => unlock("cards", x)); box = null; sc.comm("", "", ""); sc.evidence(c.stage.evidence = "");
  const p = await new Promise<string>((res) => { const pick = (id: string) => { sfx("key"); offKeys?.(); offKeys = null; res(id); }; const kids = o.map((id, i) => cardEl(id, { idx: i + 1, onclick: () => pick(id) }));
    const root = h("div", { cls: "reward panel" }, h("h2", {}, slot === 1 ? "What's left in the gate" : "What you can carry back"), h("p", {}, "Take one card for your deck. It can turn up from the next fight on."), h("div", { cls: "trio" }, kids.map((k, i) => h("div", {}, k, h("q", {}, CARD[o[i]].flavour)))), h("div", { cls: "row" }, h("button", { cls: "key", onclick: () => deckView(c) }, "See my deck", h("kbd", {}, "D")), h("button", { cls: "key", "data-id": "none", onclick: () => pick("") }, `Take none, regain 4 steps (${c.steps} → ${Math.min(RULES.steps, c.steps + 4)})`, h("kbd", {}, "0"))));
    $("#ui").replaceChildren(root); kids[0].focus(); offKeys = pushKeys((e) => { if (/^[1-3]$/.test(e.key)) return pick(o[+e.key - 1]), true; if (e.key === "0") return pick(""), true; if (e.key.toLowerCase() === "d") return deckView(c), true; if (e.key === "Escape") return openMenu(), true; return walk(root, e); }); });
  alive(me); c.done.push("reward." + slot); if (p) c.deck.push(p); else c.steps = Math.min(RULES.steps, c.steps + 4); c.flags["reward" + slot] = p || "none"; c.pc++; save(); $("#ui").replaceChildren();
}
async function booth(c: Campaign, me: number) {
  if (c.done.includes("booth")) { c.pc++; return; } save(); saveSlot("prep", c); box = null; let ok = false;
  while (!ok) {
    const p = await new Promise<string>((res) => { const b = (id: string, t: string, n: string) => h("button", { cls: "opt", "data-id": id, disabled: id === "sit" && c.steps >= RULES.steps, onclick: () => { sfx("key"); offKeys?.(); offKeys = null; res(id); } }, h("span", {}, t, h("small", {}, n)));
      const root = h("div", { cls: "reward panel boothp" }, h("h2", {}, "Fifteen minutes"), h("p", {}, `You're ${c.steps} steps from the edge, out of ${RULES.steps}. There's time for one of these.`), h("div", { cls: "opts" }, b("sit", "Sit down and finish the coffee", c.steps >= RULES.steps ? "You're as steady as you get." : `Steps ${c.steps} → ${Math.min(RULES.steps, c.steps + ENCOUNTERS.booth.sitSteps)}.`), b("drop", "Clear out the bag", "Remove one card, so you see the others more often."), b("copy", "Dub a tape", "Copy one card you already have.")), h("div", { cls: "row" }, h("button", { cls: "key", onclick: () => deckView(c) }, "See my deck", h("kbd", {}, "D"))));
      $("#ui").replaceChildren(root); root.querySelector<HTMLElement>(".opt:not(:disabled)")!.focus(); offKeys = pushKeys((e) => (e.key.toLowerCase() === "d" ? (deckView(c), true) : e.key === "Escape" ? (openMenu(), true) : walk(root, e))); });
    alive(me); if (p === "sit") { c.steps = Math.min(RULES.steps, c.steps + ENCOUNTERS.booth.sitSteps); ok = true; }
    else { const id = await chooseCard(c, p === "drop" ? "Remove which card?" : "Copy which card?"); alive(me); if (id) { if (p === "drop") c.deck.splice(c.deck.indexOf(id), 1); else c.deck.push(id); ok = true; } }
    if (ok) c.flags.booth = p;
  }
  c.done.push("booth"); c.pc++; save(); $("#ui").replaceChildren();
}
function chooseCard(c: Campaign, t: string): Promise<CardId | null> { return new Promise((res) => { let v: CardId | null = null; const m = modal(t, [h("div", { cls: "minis" }, [...new Set(c.deck)].sort().map((id) => h("div", { cls: "cell" }, cardEl(id, { onclick: () => { v = id; m.close(); } }), h("small", {}, `× ${c.deck.filter((x) => x === id).length}`))))], { cls: "wide", onclose: () => res(v) }); }); }
