import { h } from "./dom.ts"; import { art } from "./art.ts"; import { CARD, type CardId } from "../engine/combat.ts";
export function cardEl(id: CardId, o: { idx?: number; why?: string | null; tag?: "button" | "div"; onclick?: () => void } = {}) {
  const c = CARD[id];
  return h(o.tag ?? "button", { cls: `card k-${c.kind}${o.why ? " no" : ""}`, "data-id": id, onclick: o.onclick, "aria-label": `${c.name}. Cost ${c.cost} moves. Play: ${c.playText} Tape: ${c.tapeText}${o.why ? " Unavailable: " + o.why : ""}` },
    h("span", { cls: "cost", title: "Moves" }, String(c.cost)), h("span", { cls: "pic", style: `background-image:url("${art("card_" + id)}")` }), h("span", { cls: "nm" }, c.name),
    h("span", { cls: "r play" }, h("i", {}, "PLAY"), h("em", {}, c.playText)), h("span", { cls: "r tape" }, h("i", {}, "TAPE"), h("em", {}, c.tapeText)), o.idx != null ? h("kbd", {}, String(o.idx)) : null);
}
