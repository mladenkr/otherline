/** Turns the .scene text files into a flat, resumable program. Used by the build and by the tests. */
export type Line = { t: "line"; id: string; who: string; ch: string; ex: string; text: string };
export type Item = { id: string; label: string; note?: string; at?: number };
export type Node =
  | Line
  | { t: "stage"; op: string; arg: string }
  | { t: "if"; flag: string; val: string; to: number }
  | { t: "jmp"; to: number }
  | { t: "hub"; id: string; need: string[]; exit: string; items: Item[]; end: number }
  | { t: "puzzle"; id: string; prompt: Line | null; items: (Item & { ok: boolean })[]; end: number }
  | { t: "back"; to: number }
  | { t: "choice"; id: string; prompt: Line | null; items: Item[] }
  | { t: "act"; label: string }
  | { t: "battle"; enemy: string } | { t: "reward"; slot: number } | { t: "booth" }
  | { t: "goto"; scene: string } | { t: "finish" };
export type Script = Record<string, Node[]>;

const LINE = /^([a-z]{2}\.\d+) ([A-Z])(?:@(\w+))?(?::(\w+))? \| (.+)$/;
export function parseLine(s: string): Line | null {
  const m = LINE.exec(s);
  return m ? { t: "line", id: m[1], who: m[2], ch: m[3] ?? "", ex: m[4] ?? "", text: m[5].trim() } : null;
}
export function compile(files: string[]): Script {
  const out: Script = {}; const ids = new Set<string>();
  let cur: Node[] = []; let name = "";
  const ifs: { cond: number; jumps: number[] }[] = [];
  let hub: { at: number; kind: "hub" | "puzzle"; open: boolean } | null = null;
  let choice: Extract<Node, { t: "choice" }> | null = null;
  const fail = (m: string, l: string) => { throw new Error(`${name}: ${m}: ${l}`); };
  const closeItem = () => { if (hub?.open) { cur.push({ t: "back", to: hub.at }); hub.open = false; } };
  for (const raw of files.join("\n").split("\n")) {
    const l = raw.trim(); if (!l || l.startsWith("#")) continue;
    if (l.startsWith("===")) { name = l.slice(3).trim(); cur = out[name] = []; choice = null; continue; }
    const item = /^\* (\w+) \| (.*)$/.exec(l);
    if (item) {
      if (hub) {
        closeItem(); const n = cur[hub.at] as Extract<Node, { t: "hub" | "puzzle" }>;
        if (n.t === "hub") n.items.push({ id: item[1], label: item[2], at: cur.length });
        else { const k = item[2].lastIndexOf("|"); n.items.push({ id: item[1], label: item[2].slice(0, k).trim(), ok: item[2].slice(k + 1).trim() === "yes", at: cur.length }); }
        hub.open = true;
      } else if (choice) { const [label, note] = item[2].split("|").map((x) => x.trim()); choice.items.push({ id: item[1], label, note: note || undefined }); }
      else fail("stray option", l);
      continue;
    }
    if (choice?.items.length) choice = null;
    const line = parseLine(l);
    if (line) {
      if (ids.has(line.id)) fail("duplicate id", l); ids.add(line.id);
      const h = hub && (cur[hub.at] as Node);
      if (choice) choice.prompt = line;
      else if (h && h.t === "puzzle" && !h.items.length) h.prompt = line;
      else cur.push(line);
      continue;
    }
    if (l.startsWith("? ")) { choice = { t: "choice", id: l.slice(2).trim(), prompt: null, items: [] }; cur.push(choice); continue; }
    if (l.startsWith("@")) { const m = /^@(\w+)\s*(.*)$/.exec(l)!; cur.push({ t: "stage", op: m[1], arg: m[2] }); continue; }
    const m = /^:(\w+)\s*(.*)$/.exec(l) ?? fail("cannot read", l)!; const [, op, arg] = m as RegExpExecArray;
    switch (op) {
      case "if": { const [flag, val] = arg.split("="); ifs.push({ cond: cur.length, jumps: [] }); cur.push({ t: "if", flag, val, to: -1 }); break; }
      case "else": { const f = ifs.at(-1)!; f.jumps.push(cur.length); cur.push({ t: "jmp", to: -1 }); (cur[f.cond] as any).to = cur.length; f.cond = -1; break; }
      case "end": { const f = ifs.pop()!; if (f.cond >= 0) (cur[f.cond] as any).to = cur.length; for (const j of f.jumps) (cur[j] as any).to = cur.length; break; }
      case "hub": { const h = /^(\w+) need=(\S+) exit="(.+)"$/.exec(arg)!; hub = { at: cur.length, kind: "hub", open: false }; cur.push({ t: "hub", id: h[1], need: h[2].split(","), exit: h[3], items: [], end: -1 }); break; }
      case "puzzle": hub = { at: cur.length, kind: "puzzle", open: false }; cur.push({ t: "puzzle", id: arg, prompt: null, items: [], end: -1 }); break;
      case "endhub": case "endpuzzle": closeItem(); (cur[hub!.at] as any).end = cur.length; hub = null; break;
      case "act": cur.push({ t: "act", label: arg }); break;
      case "battle": cur.push({ t: "battle", enemy: arg }); break;
      case "reward": cur.push({ t: "reward", slot: +arg }); break;
      case "booth": cur.push({ t: "booth" }); break;
      case "goto": cur.push({ t: "goto", scene: arg }); break;
      case "finish": cur.push({ t: "finish" }); break;
      default: fail("unknown flow", l);
    }
  }
  for (const [n, s] of Object.entries(out)) for (const x of s) {
    if (x.t === "goto" && !out[x.scene]) throw new Error(`${n}: goto missing scene ${x.scene}`);
    if ("to" in x && x.to < 0) throw new Error(`${n}: open branch`);
  }
  return out;
}
