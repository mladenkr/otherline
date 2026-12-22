type Kid = Node | string | null | undefined | false;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: (Kid | Kid[])[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v as EventListener);
    else if (k === "html") e.innerHTML = v as string;
    else if (k === "cls") e.className = v as string;
    else e.setAttribute(k, v === true ? "" : String(v));
  }
  for (const k of kids.flat()) if (k) e.append(k);
  return e;
}
export const $ = <T extends HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const W = 1920, H = 1080;
export function fit() {
  const k = Math.min(innerWidth / W, innerHeight / H), s = $("#stage");
  s.style.transform = `translate(${Math.round((innerWidth - W * k) / 2)}px, ${Math.round((innerHeight - H * k) / 2)}px) scale(${k})`;
}
/* Keyboard: one stack; only the top handler hears a key. */
type KeyFn = (e: KeyboardEvent) => boolean | void;
const keys: { id: symbol; fn: KeyFn }[] = [];
let quietUntil = 0;
/** Ignore keys briefly after a scene change so a held "advance" never fires the next screen's action. */
export const quiet = (ms = 260) => { quietUntil = performance.now() + ms; };
export function pushKeys(fn: KeyFn): () => void { const id = Symbol(); keys.push({ id, fn }); return () => { const i = keys.findIndex((k) => k.id === id); if (i >= 0) keys.splice(i, 1); }; }
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const top = keys.at(-1); if (!top) return;
  if ((e.key === "Enter" || e.key === " ") && (e.repeat || performance.now() < quietUntil)) { e.preventDefault(); return; }
  if (top.fn(e)) e.preventDefault();
});
/** Arrow keys walk the buttons of a container. */
export function walk(root: HTMLElement, e: KeyboardEvent): boolean {
  const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return false;
  if ((document.activeElement as HTMLInputElement)?.type === "range" && /Left|Right/.test(e.key)) return false;
  const b = [...root.querySelectorAll<HTMLElement>("button:not(:disabled), input")].filter((x) => x.offsetParent); if (!b.length) return true;
  const i = b.indexOf(document.activeElement as HTMLElement); b[(i + d + b.length) % b.length].focus(); return true;
}
export function modal(title: string, body: Kid[], opts: { cls?: string; onclose?: () => void; close?: boolean } = {}) {
  const prev = document.activeElement as HTMLElement | null;
  const box = h("section", { cls: "panel modal " + (opts.cls ?? ""), role: "dialog", "aria-label": title, "aria-modal": "true" },
    h("header", {}, h("h2", {}, title), opts.close === false ? null : h("button", { cls: "key small", onclick: () => close() }, "Close", h("kbd", {}, "Esc"))), h("div", { cls: "body" }, body));
  const veil = h("div", { cls: "veil" }, box);
  const off = pushKeys((e) => {
    if (e.key === "Escape" && opts.close !== false) { close(); return true; }
    if (e.key === "Tab") { const f = [...box.querySelectorAll<HTMLElement>("button:not(:disabled), input")]; if (!f.length) return true; const i = f.indexOf(document.activeElement as HTMLElement); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); return true; }
    return walk(box, e);
  });
  $("#modals").append(veil); (box.querySelector<HTMLElement>(".body button:not(:disabled), .body input") ?? box.querySelector<HTMLElement>("button"))?.focus();
  let open = true;
  function close() { if (!open) return; open = false; off(); veil.remove(); prev?.isConnected && prev.focus(); opts.onclose?.(); }
  return { box, close };
}
export function ask(title: string, text: string, yes: string, no = "Cancel"): Promise<boolean> {
  return new Promise((r) => { let v = false; const m = modal(title, [h("p", {}, text), h("div", { cls: "row" }, h("button", { cls: "key", onclick: () => { m.close(); } }, no), h("button", { cls: "key orange", onclick: () => { v = true; m.close(); } }, yes))], { cls: "ask", onclose: () => r(v) }); });
}
export function toast(t: string) { const e = h("div", { cls: "toast", role: "status" }, t); $("#stage").append(e); setTimeout(() => e.remove(), 2600); }
