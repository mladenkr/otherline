/** Gameplay RNG. State is one uint32 so it saves with the battle. Never use for cosmetics. */
export function next(s: number): [number, number] {
  s = (s + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, s];
}
export function shuffle<T>(a: T[], s: number): [T[], number] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    let r: number;
    [r, s] = next(s);
    const j = Math.floor(r * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return [b, s];
}
export function hash(...parts: (string | number)[]): number {
  let h = 2166136261;
  for (const c of parts.join("|")) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
