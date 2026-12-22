import { h, $ } from "./dom.ts"; import { art, preload } from "./art.ts"; import type { Stage } from "../state.ts";
export const NAMES: Record<string, string> = { R: "Rei", M: "Midori", T: "Toba", H: "Haru", O: "Mr. Onodera", S: "Homeward Calling Service", C: "The Last Conductor", N: "" };
export const ACTOR: Record<string, string> = { R: "rei", M: "midori", T: "toba", O: "onodera", C: "conductor" };
const DEF: Record<string, string> = { rei: "neutral", midori: "neutral", toba: "neutral", onodera: "asleep", conductor: "neutral" };
export const EVID: Record<string, { head: string; rows: string[]; tone?: string }> = {
  tag: { head: "SPEAKER GROUP 4", rows: ["RELIEF SERVICE", "SUSPENDED UNTIL", "99.09.09"], tone: "tag" },
  tape: { head: "KASANE  LINE MONITOR", rows: ["99.09.09   00:17", "INCOMING · PLATFORM 04", "4 RINGS"], tone: "lcd" },
  tape2: { head: "PLATFORM 04 · LINE 1", rows: ["RESUMED", "01:18"], tone: "lcd" },
  ticket: { head: "RELIEF SERVICE", rows: ["TRIAL RUN", "TONIGHT  25:17", "1 PASSENGER · RESERVED"], tone: "tag" },
  card: { head: "KUROSE", rows: ["CALLER   H.", "CALLED   R.", "RINGS   4", "ANSWERED   NO", "CASE   OPEN"] },
  slip: { head: "RELIEF TRAIN", rows: ["CERTIFY ON 1 FARE", "SUSPENDED UNTIL 99.09.09", "Attach message. Play it to whoever picks up, if this thing ever runs again.", "H. Kurose"] },
  log: { head: "TRIP LOG", rows: ["TRIAL 1   NOV 1992", "FARE  SUDO, K.   STATUS  ARRIVED", "DESTINATION  ________", "TRIAL 2   TONIGHT", "FARE  KUROSE   RESERVED"] },
  rules: { head: "RELIEF SERVICE", rows: ["1 FARE: CERTIFY. ALL 31 PLATFORMS.", "0 FARES: LAPSE.", "SUSPENDED UNTIL 99.09.09", "ATTACH MESSAGE. PLAY TO WHOEVER ANSWERS."] },
};
let cur = "";
export async function setBg(name: string, fast = false) {
  if (name === cur) return; cur = name; await preload("bg_" + name); const root = $("#bg");
  const d = h("div", { cls: "bg " + name, style: `background-image:url("${art("bg_" + name)}")` }); root.append(d);
  if (!fast) d.classList.add("in"); setTimeout(() => { while (root.firstChild && root.firstChild !== root.lastChild) root.firstChild.remove(); }, fast ? 0 : 700);
}
export function setCast(st: Stage) {
  const root = $("#cast"); const on = new Set(Object.keys(st.cast));
  root.querySelectorAll<HTMLElement>(".actor").forEach((e) => { if (!on.has(e.dataset.who!)) e.remove(); });
  for (const [who, { pos, ex }] of Object.entries(st.cast)) {
    let e = root.querySelector<HTMLElement>(`[data-who=${who}]`);
    if (!e) { e = h("div", { cls: "actor", "data-who": who }, h("img", { alt: "" })); root.append(e); }
    e.className = `actor ${who} ${pos}`; const src = art(`${who}_${ex || DEF[who]}`), im = e.querySelector("img")!; if (im.getAttribute("src") !== src) im.src = src;
  }
}
export function speak(who: string, ch: string) {
  const a = ch ? "" : ACTOR[who] ?? ""; $("#cast").querySelectorAll<HTMLElement>(".actor").forEach((e) => e.classList.toggle("dim", who !== "N" && !!who && e.dataset.who !== a && !ch));
}
export function parseCast(arg: string): Stage["cast"] { const o: Stage["cast"] = {}; for (const p of arg.split(/\s+/).filter(Boolean)) { const [w, pos, ex] = p.split(":"); o[w] = { pos: pos ?? "left", ex: ex ?? DEF[w] }; } return o; }
/** Someone on a radio is a small picture in a machine, never a person standing here. */
export function comm(who: string, ch: string, ex: string) {
  const c = $("#comm"); if (!ch || ch === "pa") { const horn = ch === "pa" && who !== "C"; c.className = horn ? "comm pa" : "comm off"; c.replaceChildren(...(horn ? [h("div", { cls: "horn" }), h("span", {}, "PUBLIC ADDRESS")] : [])); return; }
  if (ch === "radio") { c.className = "comm radio"; c.replaceChildren(h("div", { cls: "port", style: `background-image:url("${art(`${ACTOR[who]}_${ex || "neutral"}`)}")` }), h("span", {}, "RADIO · CONTROL ROOM")); }
  else { c.className = "comm line"; c.replaceChildren(h("div", { cls: "wave" }, ...Array.from({ length: 18 }, (_, i) => h("i", { style: `--i:${i};--h:${20 + ((i * 37) % 70)}%` }))), h("span", {}, ch === "tape" ? "TAPE PLAYBACK" : "ON THE LINE")); }
}
export function evidence(id: string) { const e = $("#evidence"); e.replaceChildren(); const v = EVID[id]; if (!v) return; e.append(h("div", { cls: "evid " + (v.tone ?? "") }, h("b", {}, v.head), v.rows.map((r) => h("p", { cls: /[a-z]{4}/.test(r) ? "hand" : "" }, r)))); }
export async function setCg(id: string) { const e = $("#cg"); if (!id) { e.replaceChildren(); e.className = ""; return; } await preload("cg_" + id); e.className = "on"; e.replaceChildren(h("img", { src: art("cg_" + id), alt: "" })); }
export async function restore(st: Stage) { cur = ""; $("#bg").replaceChildren(); $("#cast").replaceChildren(); if (st.bg) await setBg(st.bg, true); setCast(st); await setCg(st.cg); evidence(st.evidence); fx(st.fx); clock(st.time); comm("", "", ""); }
export const fx = (n: string) => { $("#fx").className = n; };
export const clock = (t: string) => { const e = $("#clock"); e.textContent = t; e.className = t ? "on" : ""; };
export function clearScene() { cur = ""; for (const s of ["#bg", "#cast", "#cg", "#evidence", "#comm", "#ui"]) $(s).replaceChildren(); $("#cg").className = ""; $("#comm").className = "comm off"; fx(""); clock(""); }
