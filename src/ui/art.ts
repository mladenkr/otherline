/** Art lookup. __ART__ is the list of files present at build time; anything missing gets a drawn stand-in. */
declare const __ART__: string[];
const have = new Set(__ART__);
const ALIAS: Record<string, string> = {
  bg_platform_gate_dead: "bg_platform_gate", bg_exchange_choir: "bg_exchange", bg_crossing_hound: "bg_crossing", bg_platform_train_leaving: "bg_platform_train", conductor_neutral: "enemy_conductor",
};
const PAL: Record<string, string[]> = { rei: ["#f0762b", "#23335e", "#17171f"], midori: ["#f4c430", "#efe4c8", "#15362f"], toba: ["#6d2c52", "#c9b59a", "#4c4a52"], onodera: ["#6f7f8c", "#d8d2c2", "#30302f"], conductor: ["#1b2036", "#f5efe0", "#e2471f"],
  ticket: ["#d9d2bd", "#e2471f", "#2b3350"], choir: ["#2f7f6d", "#efe4c8", "#d8352a"], hound: ["#f2a63a", "#d8352a", "#4b57b8"],
  platform: ["#2a3a8c", "#8d86d6", "#f3c12f"], exchange: ["#1f6b5e", "#d9e0c4", "#d8352a"], crossing: ["#4b3a86", "#8aa0d8", "#f2a63a"], booth: ["#e9c98a", "#f0762b", "#26397a"], title: ["#26397a", "#b7a3e0", "#e2471f"] };
export function art(name: string): string {
  const n = ALIAS[name] && !have.has(name + ".webp") ? ALIAS[name] : name;
  return have.has(n + ".webp") ? `art/${n}.webp` : stand(name);
}
export const hasArt = (n: string) => have.has(n + ".webp") || have.has((ALIAS[n] ?? "") + ".webp");
function stand(name: string): string {
  const parts = name.split("_"), key = parts.find((p) => PAL[p]) ?? "title", [a, b, c] = PAL[key]; let s: string;
  if (/^(rei|midori|toba|onodera|conductor)_/.test(name)) s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900"><path d="M60 900q10-420 170-470h140q160 50 170 470z" fill="${a}"/><path d="M220 900v-450h160v450z" fill="${b}"/><circle cx="300" cy="280" r="120" fill="#e9b48c"/><path d="M165 330q-20-190 135-200 155 10 135 200-20-110-135-120-115 10-135 120z" fill="${c}"/><text x="300" y="300" font-size="40" text-anchor="middle" font-family="sans-serif">${parts.at(-1)}</text></svg>`;
  else if (name.startsWith("enemy_")) s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 700"><path d="M350 40l280 200-60 400H130L70 240z" fill="${a}" stroke="#15151d" stroke-width="12"/><circle cx="260" cy="300" r="46" fill="${b}"/><circle cx="440" cy="300" r="46" fill="${b}"/><path d="M200 480h300" stroke="${c}" stroke-width="26"/></svg>`;
  else s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><rect width="1600" height="900" fill="${a}"/><path d="M0 0h1600v380L900 470H0z" fill="${b}" opacity=".5"/><path d="M0 700l1600-120v320H0z" fill="#1b2036" opacity=".55"/><path d="M0 700l1600-120v26L0 740z" fill="${c}"/></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(s);
}
const cache = new Map<string, Promise<void>>(), kept: HTMLImageElement[] = [];
export function preload(...names: string[]): Promise<unknown> {
  return Promise.all(names.filter(Boolean).map((n) => { const u = art(n); if (!cache.has(u)) cache.set(u, new Promise((r) => { const i = new Image(); kept.push(i); i.onload = i.onerror = () => r(); i.src = u; })); return cache.get(u); }));
}
let warmed = false;
/** Fetches all art quietly from the title screen on, faces first, so nothing arrives late over a network. Four at a time leaves room for what the scene needs now. */
export function warm() {
  if (warmed) return; warmed = true; const rank = ["rei", "midori", "onodera", "toba", "bg", "card", "enemy", "cg"], r = (f: string) => rank.indexOf(f.split("_")[0]);
  const q = [...__ART__].sort((a, b) => r(a) - r(b)).map((f) => f.replace(".webp", "")); const next = async (): Promise<void> => { const n = q.shift(); if (n) { await preload(n); return next(); } };
  for (let i = 0; i < 4; i++) void next();
}
