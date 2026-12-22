/** All sound is synthesised here. No files, no samples.
 *  Musical idea: the four rings, "two short pairs" (♪♪ ♪♪), as pitches A–E, G–D. */
import { settings } from "../state.ts";
let ac: AudioContext | null = null; let master: GainNode, mus: GainNode, sfxG: GainNode, voiceG: GainNode, verb: ConvolverNode, noiseBuf: AudioBuffer;
let track = "", want = "", timer = 0, step = 0, nextT = 0, trackGain: GainNode | null = null;
export function captureStream(): MediaStream | null { if (!ac) return null; const d = ac.createMediaStreamDestination(); master.connect(d); return d.stream; }
export function level(): number { return ac ? ac.currentTime : -1; }
export function initAudio() {
  if (ac) { if (ac.state === "suspended") ac.resume().catch(() => {}); return; }
  try { ac = new AudioContext(); } catch { return; }
  master = ac.createGain(); const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; master.connect(comp).connect(ac.destination);
  mus = ac.createGain(); sfxG = ac.createGain(); voiceG = ac.createGain(); for (const g of [mus, sfxG, voiceG]) g.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  verb = ac.createConvolver(); const ir = ac.createBuffer(2, ac.sampleRate * 1.8, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3.2); }
  verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = 0.22; verb.connect(vg).connect(mus);
  applyVolumes(); if (want) { const w = want; want = ""; music(w); }
  document.addEventListener("visibilitychange", () => { if (!ac) return; document.hidden ? ac.suspend().catch(() => {}) : ac.resume().catch(() => {}); });
}
export function applyVolumes() { if (!ac) return; const t = ac.currentTime; master.gain.setTargetAtTime(settings.mute ? 0 : 0.9, t, 0.03); mus.gain.setTargetAtTime(settings.music * 0.7, t, 0.03); sfxG.gain.setTargetAtTime(settings.sfx * 1.5, t, 0.03); voiceG.gain.setTargetAtTime(settings.voice, t, 0.03); }
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

type Env = { a?: number; d?: number; s?: number; r?: number };
function tone(out: AudioNode, t: number, f: number, len: number, vol: number, type: OscillatorType = "sine", e: Env = {}, fm = 0, ratio = 2, wet = 0) {
  if (!ac) return; const g = ac.createGain(), o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  const a = e.a ?? 0.006, r = e.r ?? 0.12, s = e.s ?? 0.5;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(vol * s, t + a, e.d ?? 0.15); g.gain.setTargetAtTime(0, t + len, r);
  if (fm) { const m = ac.createOscillator(), mg = ac.createGain(); m.frequency.value = f * ratio; mg.gain.setValueAtTime(f * fm, t); mg.gain.setTargetAtTime(f * fm * 0.15, t, 0.18); m.connect(mg).connect(o.frequency); m.start(t); m.stop(t + len + r * 6); }
  o.connect(g).connect(out); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w).connect(verb); }
  o.start(t); o.stop(t + len + r * 6);
}
function noise(out: AudioNode, t: number, len: number, vol: number, freq: number, q = 1, type: BiquadFilterType = "bandpass", to = freq) {
  if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len + 0.02);
}
/* ---------- music ---------- */
type Trk = { bpm: number; bars: number; chords: number[][]; bass?: string; keys?: string; lead?: (number | null)[]; pluck?: string; drums?: { k?: string; s?: string; h?: string }; pad?: number; hiss?: number; leadVoice?: "bell" | "fm" | "flute"; swing?: number };
const _ = null;
// chords are MIDI note lists, one per bar; patterns are 16 steps, x = hit, - = rest
const AM = [57, 60, 64, 67], F = [53, 57, 60, 64], G = [55, 59, 62, 65], EM = [52, 55, 59, 62], DM = [50, 57, 60, 65], C = [48, 55, 59, 64], BB = [46, 53, 58, 62], E7 = [52, 56, 59, 62];
const T: Record<string, Trk> = {
  title: { bpm: 76, bars: 8, chords: [AM, F, C, G, AM, F, DM, E7], bass: "x-----x-x-------", keys: "--x---x---x---x-", pad: 0.03, lead: [81, _, 81, _, 76, _, _, _, 79, _, 79, _, 74, _, _, _], leadVoice: "bell", hiss: 0.004 },
  station: { bpm: 88, bars: 4, chords: [F, EM, DM, C], bass: "x--x--x---x-x---", keys: "x---x-----x--x--", drums: { h: "--x---x---x---x-", k: "x---------x-----", s: "----x-------x---" }, swing: 0.12, lead: [_, _, _, _, 76, _, 74, _, _, _, 72, _, _, _, _, _, _, _, _, _, 71, _, 72, _, 74, _, _, _, _, _, _, _], leadVoice: "flute" },
  investigate: { bpm: 70, bars: 4, chords: [AM, AM, F, E7], bass: "x---------x-----", pluck: "x--x--x---x--x--", pad: 0.02, hiss: 0.007 },
  dread: { bpm: 60, bars: 2, chords: [[45, 52, 58], [44, 51, 58]], pad: 0.05, bass: "x-------x-------", hiss: 0.01, lead: [82, _, 82, _, _, _, 81, _, 81, _, _, _, _, _, _, _], leadVoice: "bell" },
  ticket: { bpm: 112, bars: 4, chords: [AM, AM, F, G], bass: "x-xx--x-x-xx--x-", drums: { k: "x-----x-x-------", s: "----x-------x--x", h: "x-x-x-x-x-x-x-x-" }, keys: "----x-------x---", lead: [81, _, 81, _, 76, _, 76, _, _, _, 79, _, 79, _, 74, _], leadVoice: "fm" },
  choir: { bpm: 96, bars: 4, chords: [DM, BB, DM, E7], bass: "x-----x-x-----x-", drums: { k: "x-------x-----x-", s: "----x-------x---", h: "--x---x---x---xx" }, pad: 0.045, lead: [74, _, 74, _, _, _, 77, _, 77, _, _, _, 76, _, _, _, 72, _, 72, _, _, _, 74, _, 74, _, _, _, _, _, _, _], leadVoice: "flute" },
  hound: { bpm: 132, bars: 4, chords: [EM, EM, C, DM], bass: "x-x-x-xxx-x-x-xx", drums: { k: "x--x--x-x--x--x-", s: "----x-------x---", h: "xxxxxxxxxxxxxxxx" }, pluck: "x--x--x--x--x-x-", lead: [76, _, 76, _, _, _, _, _, 79, _, 79, _, _, _, 74, _], leadVoice: "fm" },
  conductor: { bpm: 120, bars: 8, chords: [AM, F, DM, E7, AM, C, BB, E7], bass: "x-xxx-x-x-xxx-x-", drums: { k: "x---x---x---x---", s: "----x-------x--x", h: "--x---x---x---x-" }, keys: "x-----x-----x---", pad: 0.03, lead: [81, _, 81, _, 76, _, _, _, 79, _, 79, _, 74, _, _, _, 77, _, 77, _, 76, _, 74, _, 71, _, _, _, 68, _, _, _], leadVoice: "bell" },
  arrival: { bpm: 72, bars: 4, chords: [C, F, C, E7], pad: 0.05, bass: "x-------x-------", lead: [84, _, 83, _, 79, _, 76, _, 77, _, 79, _, 72, _, _, _], leadVoice: "bell" },
  booth: { bpm: 80, bars: 4, chords: [C, AM, F, G], bass: "x-------x--x----", keys: "x--x----x---x---", swing: 0.14, hiss: 0.004, lead: [_, _, _, _, _, _, _, _, 76, _, 74, _, 72, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, 74, _, 76, _], leadVoice: "flute" },
  motif: { bpm: 58, bars: 4, chords: [AM, F, C, G], keys: "x-------x-------", lead: [81, _, 81, _, 76, _, 76, _, _, _, _, _, _, _, _, _, 79, _, 79, _, 74, _, 74, _, _, _, _, _, _, _, _, _], leadVoice: "bell" },
  broadcast: { bpm: 84, bars: 4, chords: [F, G, AM, C], bass: "x---x---x---x-x-", keys: "x--x--x---x--x--", pad: 0.03, drums: { h: "--x---x---x---x-" }, lead: [81, _, 81, _, 76, _, 76, _, 79, _, 79, _, 74, _, 76, _], leadVoice: "bell" },
  erase: { bpm: 54, bars: 4, chords: [F, C, DM, AM], keys: "x---------------", pad: 0.02, lead: [_, _, _, _, _, _, _, _, 76, _, 76, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _], leadVoice: "flute" },
};
// Loudness trims from measured LUFS (tests/audio.mjs).
const TRIM: Record<string, number> = { title: 2.3, station: 1.9, investigate: 2.9, dread: 2.5, ticket: 1.8, choir: 2.0, hound: 1.5, conductor: 1.5, arrival: 2.4, booth: 2.5, motif: 3.6, broadcast: 2.0, erase: 4 };
export const TRACKS = Object.keys(T);
export function music(name: string) {
  if (name === want) return; want = name; if (!ac) return;
  const t = ac.currentTime; if (trackGain) { const g = trackGain; g.gain.setTargetAtTime(0, t, 0.25); setTimeout(() => g.disconnect(), 1800); trackGain = null; }
  clearInterval(timer); track = name; if (!T[name]) return;
  trackGain = ac.createGain(); trackGain.gain.setValueAtTime(0, t); trackGain.gain.linearRampToValueAtTime(TRIM[name] ?? 1, t + 0.4); trackGain.connect(mus);
  step = 0; nextT = t + 0.12; timer = window.setInterval(tick, 40); tick();
}
function tick() {
  if (!ac || !trackGain || ac.state !== "running") return; const k = T[track], s16 = 60 / k.bpm / 4;
  if (nextT < ac.currentTime - 0.3) nextT = ac.currentTime + 0.05;
  while (nextT < ac.currentTime + 0.18) {
    const i = step % 16, bar = Math.floor(step / 16) % k.bars, ch = k.chords[bar % k.chords.length], o = trackGain;
    const t = nextT + (i % 2 ? (k.swing ?? 0) * s16 : 0); const hit = (p?: string) => p?.[i] === "x";
    if (i === 0) { if (k.pad) for (const n of ch) tone(o, t, hz(n + 12), s16 * 15, k.pad, "triangle", { a: 0.5, s: 0.9, r: 0.5 }, 0, 2, 0.6); if (k.hiss) noise(o, t, s16 * 16.2, k.hiss * 3, 5200, 0.4); }
    if (hit(k.bass)) tone(o, t, hz(ch[0] - 12 + (i % 8 === 6 ? 7 : 0)), s16 * 1.5, 0.2, "sine", { s: 0.6, r: 0.06 }, 1.1, 1);
    if (hit(k.keys)) ch.slice(1).forEach((n, j) => tone(o, t + j * 0.006, hz(n + 12), s16 * 2.4, 0.045, "sine", { s: 0.35, d: 0.2, r: 0.2 }, 0.7, 14 / 7, 0.4));
    if (hit(k.pluck)) tone(o, t, hz(ch[(step * 3 + bar) % ch.length] + 12), s16 * 0.6, 0.06, "triangle", { s: 0.12, d: 0.07, r: 0.12 }, 0, 2, 0.5);
    if (hit(k.drums?.k)) { tone(o, t, 54, 0.07, 0.42, "sine", { s: 0.3, d: 0.05, r: 0.05 }, 1.4, 0.5); }
    if (hit(k.drums?.s)) { noise(o, t, 0.13, 0.17, 1900, 0.7); tone(o, t, 190, 0.03, 0.08, "triangle"); }
    if (hit(k.drums?.h)) noise(o, t, 0.045, 0.05, 8200, 0.8, "highpass");
    const L = k.lead; if (L) { const n = L[step % L.length]; const phrase = Math.floor(step / L.length) % 2 === 0 || L.length > 16; if (n != null && phrase) {
      if (k.leadVoice === "bell") tone(o, t, hz(n), s16 * 1.4, 0.07, "sine", { s: 0.2, d: 0.25, r: 0.5 }, 1.5, 3.5, 0.9);
      else if (k.leadVoice === "fm") tone(o, t, hz(n), s16 * 1.2, 0.06, "square", { s: 0.3, d: 0.1, r: 0.1 }, 0.4, 1, 0.4);
      else tone(o, t, hz(n), s16 * 2.2, 0.055, "triangle", { a: 0.04, s: 0.8, r: 0.18 }, 0, 2, 0.8); } }
    step++; nextT += s16;
  }
}
/* ---------- effects ---------- */
function bell(t: number, len = 0.42) { for (let i = 0; i < len / 0.05; i++) { tone(sfxG, t + i * 0.05, i % 2 ? 1180 : 940, 0.035, 0.13, "square", { s: 0.7, r: 0.02 }, 0.5, 1.41); } tone(sfxG, t, 2350, len, 0.03, "sine", { s: 0.8, r: 0.25 }); }
/** The four rings: two short pairs. Same rhythm as the lamp flash in the UI. */
export const RING_AT = [0, 620, 1560, 2180];
export function ring4() { if (!ac) return; const t = ac.currentTime + 0.05; for (const r of RING_AT) bell(t + r / 1000); }
export function murmur(text: string) { // Haru on the line: unintelligible voice-band murmur timed to the words. Text is always on screen.
  if (!ac) return; let t = ac.currentTime + 0.05; const words = text.split(/\s+/).slice(0, 26);
  for (const w of words) { const syl = Math.max(1, Math.round(w.length / 3)); for (let i = 0; i < syl; i++) { const f = 128 + ((w.charCodeAt(i % w.length) || 97) % 9) * 5; tone(voiceG, t, f, 0.07, 0.05, "sawtooth", { a: 0.015, s: 0.7, r: 0.03 }, 0.2, 5); noise(voiceG, t, 0.05, 0.012, 1500 + (w.charCodeAt(0) % 7) * 160, 5); t += 0.105; } t += /[.,?—]/.test(w) ? 0.2 : 0.045; if (t > ac.currentTime + 6) break; }
}
export function sfx(n: string) {
  if (!ac) return; const t = ac.currentTime + 0.01, g = sfxG;
  switch (n) {
    case "key": noise(g, t, 0.03, 0.25, 2600, 2); tone(g, t, 150, 0.02, 0.12, "square", { r: 0.02 }); break;
    case "tick": noise(g, t, 0.015, 0.09, 4200, 3); break;
    case "bad": tone(g, t, 150, 0.09, 0.1, "square"); break;
    case "play": noise(g, t, 0.09, 0.22, 900, 1.2, "bandpass", 3600); break;
    case "record": noise(g, t, 0.05, 0.3, 1200, 2); tone(g, t + 0.05, 330, 0.16, 0.09, "sine"); noise(g, t + 0.05, 0.5, 0.05, 5200, 0.5); break;
    case "eject": noise(g, t, 0.05, 0.3, 1800, 2); noise(g, t + 0.1, 0.04, 0.35, 700, 2); break;
    case "playback": tone(g, t, 240, 0.3, 0.07, "sawtooth", { a: 0.1, r: 0.05 }, 0.3, 0.25); tone(g, t + 0.18, 660, 0.14, 0.1, "sine", {}, 0.5, 2); tone(g, t + 0.32, 880, 0.18, 0.1, "sine", {}, 0.5, 2); break;
    case "cut": noise(g, t, 0.2, 0.34, 3200, 0.8, "bandpass", 500); tone(g, t, 420, 0.05, 0.1, "square", { r: 0.04 }); break;
    case "brace": tone(g, t, 140, 0.12, 0.26, "triangle", { r: 0.1 }); noise(g, t, 0.06, 0.12, 500, 1); break;
    case "jam": tone(g, t, 1000, 0.32, 0.09, "sine", { s: 1, r: 0.02 }); break;
    case "pull": tone(g, t, 110, 0.22, 0.34, "sawtooth", { r: 0.1 }, 0.8, 0.5); noise(g, t, 0.25, 0.22, 260, 0.8); break;
    case "held": tone(g, t, 190, 0.1, 0.16, "triangle"); break;
    case "howl": tone(g, t, 1500, 0.5, 0.12, "sawtooth", { a: 0.12, s: 1, r: 0.05 }, 0.25, 1.02); tone(g, t + 0.05, 2230, 0.45, 0.06, "sine", { a: 0.2, s: 1 }); break;
    case "coin": tone(g, t, 2100, 0.05, 0.12, "sine", { r: 0.12 }, 0.8, 2.7); tone(g, t + 0.11, 2650, 0.06, 0.12, "sine", { r: 0.25 }, 0.8, 2.7); noise(g, t + 0.1, 0.05, 0.12, 3000, 3); break;
    case "ring1": bell(t); break;
    case "pickup": noise(g, t, 0.05, 0.3, 1400, 2); tone(g, t + 0.12, 400, 0.5, 0.05, "sine", { s: 1 }); noise(g, t + 0.1, 1.4, 0.05, 2200, 0.5); break;
    case "cutoff": noise(g, t, 0.35, 0.3, 2400, 0.6, "bandpass", 240); break;
    case "gate": noise(g, t, 0.07, 0.35, 700, 2); tone(g, t + 0.25, 980, 0.12, 0.1, "square"); tone(g, t + 0.42, 780, 0.2, 0.1, "square"); break;
    case "breaker": noise(g, t, 0.1, 0.5, 320, 1); tone(g, t + 0.05, 98, 0.7, 0.2, "sawtooth", { a: 0.01, s: 0.2, d: 0.2, r: 0.2 }); break;
    case "cord": noise(g, t, 0.22, 0.16, 1100, 2, "bandpass", 2400); break;
    case "steps": for (let i = 0; i < 5; i++) noise(g, t + i * 0.34, 0.06, 0.16 - i * 0.025, 340, 1.5); break;
    case "choir": for (const m of [62, 65, 69, 70, 74]) tone(g, t + Math.random() * 0.3, hz(m), 1.6, 0.05, "sawtooth", { a: 0.4, s: 0.9, r: 0.4 }, 0.02, 0.02); for (let i = 0; i < 14; i++) noise(g, t + i * 0.06, 0.03, 0.2, 1500 + i * 60, 3); break;
    case "rumble": tone(g, t, 46, 1.6, 0.3, "sine", { a: 0.9, s: 1, r: 0.4 }, 0.6, 0.5); break;
    case "train": noise(g, t, 2.4, 0.4, 900, 0.5, "bandpass", 200); tone(g, t + 0.3, 392, 0.8, 0.06, "sine", { a: 0.2 }); tone(g, t + 0.3, 494, 0.8, 0.06, "sine", { a: 0.2 }); break;
    case "trainaway": noise(g, t, 2.8, 0.35, 260, 0.5, "bandpass", 90); break;
    case "doors": noise(g, t, 0.6, 0.25, 1800, 0.6, "bandpass", 500); tone(g, t + 0.6, 90, 0.1, 0.35, "sine"); break;
    case "reel": for (let i = 0; i < 12; i++) noise(g, t + i * 0.1, 0.05, 0.08, 1200 + (i % 2) * 300, 4); break;
    case "phones": for (let i = 0; i < 6; i++) bell(t + i * 0.23 + (i % 3) * 0.07, 0.3); break;
    case "hooks": for (let i = 0; i < 9; i++) noise(g, t + i * 0.16, 0.05, 0.2 - i * 0.018, 900 - i * 50, 3); break;
    case "win": [81, 81, 76, 84].forEach((m, i) => tone(g, t + [0, .14, .36, .5][i], hz(m), 0.2, 0.1, "sine", { r: 0.4 }, 1.2, 3.5)); break;
    case "lose": tone(g, t, 220, 1.1, 0.2, "sawtooth", { s: 0.6, r: 0.4 }, 0.3, 0.5); tone(g, t + 0.2, 207, 1.2, 0.16, "sawtooth", { s: 0.6, r: 0.4 }); break;
    case "bell1": tone(g, t, 1318, 0.12, 0.12, "sine", { s: 0.4, r: 0.6 }, 1.4, 3.5); break;
  }
}
