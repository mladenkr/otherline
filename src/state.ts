import type { Battle, CardId } from "./engine/combat.ts";
import { RULES, STARTER } from "./engine/combat.ts";

export interface Stage { bg: string; music: string; cast: Record<string, { pos: string; ex: string }>; cg: string; fx: string; time: string; chapter: string; evidence: string }
export interface Entry { deck: CardId[]; steps: number; seed: number; enemy: string }
export interface Campaign {
  v: 1; seed: number; scene: string; pc: number; flags: Record<string, string>; hub: string[];
  deck: CardId[]; steps: number; stage: Stage; battle: Battle | null; entry: Entry | null; retries: number;
  done: string[]; log: { who: string; ch: string; text: string }[]; startedAt: number; playMs: number; savedAt: number;
  tally: { recorded: number; howls: number; turns: number }; ended: boolean;
}
export interface Settings { textMs: number; autoMs: number; big: boolean; music: number; sfx: number; voice: number; mute: boolean; still: boolean; skipAll: boolean }
export interface Gallery { cg: string[]; enemies: string[]; cards: string[]; endings: string[]; runs: { ending: string; route: string; disclose: string; ms: number; turns: number; retries: number; at: number }[] }

const NS = "otherline.deadair.";
let mem: Record<string, string> = {}; export let storageOk = true;
try { localStorage.setItem(NS + "t", "1"); localStorage.removeItem(NS + "t"); } catch { storageOk = false; }
const get = (k: string) => (storageOk ? localStorage.getItem(NS + k) : mem[k] ?? null);
const put = (k: string, v: string) => { try { if (storageOk) localStorage.setItem(NS + k, v); else mem[k] = v; } catch { storageOk = false; mem[k] = v; } };
function read<T>(k: string, d: T): T { try { const s = get(k); return s ? { ...d, ...JSON.parse(s) } : d; } catch { return d; } }

export const settings: Settings = read("settings", { textMs: 18, autoMs: 1400, big: false, music: 0.6, sfx: 0.8, voice: 0.9, mute: false, still: matchMedia("(prefers-reduced-motion: reduce)").matches, skipAll: false });
export const saveSettings = () => put("settings", JSON.stringify(settings));
export const gallery: Gallery = read("gallery", { cg: [], enemies: [], cards: [], endings: [], runs: [] });
export function unlock(kind: "cg" | "enemies" | "cards" | "endings", id: string) { if (!gallery[kind].includes(id)) { gallery[kind].push(id); saveGallery(); } }
export const saveGallery = () => put("gallery", JSON.stringify(gallery));
const seen = new Set<string>(read<{ ids: string[] }>("read", { ids: [] }).ids);
export const isRead = (id: string) => seen.has(id);
export function markRead(id: string) { if (!seen.has(id)) { seen.add(id); put("read", JSON.stringify({ ids: [...seen] })); } }

export type Slot = "auto" | "prep" | "1" | "2" | "3";
export function loadSlot(s: Slot): Campaign | null {
  try { const c = JSON.parse(get("slot." + s) ?? "null") as Campaign | null; return c && c.v === 1 && c.scene ? c : null; } catch { return null; }
}
/** One setItem per save: a reload sees either the whole old state or the whole new one. */
export function saveSlot(s: Slot, c: Campaign) { c.savedAt = Date.now(); put("slot." + s, JSON.stringify(c)); }
export function newCampaign(seed: number): Campaign {
  return { v: 1, seed, scene: "opening", pc: 0, flags: {}, hub: [], deck: STARTER.slice(), steps: RULES.steps,
    stage: { bg: "", music: "", cast: {}, cg: "", fx: "", time: "", chapter: "", evidence: "" }, battle: null, entry: null, retries: 0,
    done: [], log: [], startedAt: Date.now(), playMs: 0, savedAt: 0, tally: { recorded: 0, howls: 0, turns: 0 }, ended: false };
}
