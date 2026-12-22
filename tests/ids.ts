import fs from "node:fs"; const s = fs.readFileSync(new URL("../src/ui/scene.ts", import.meta.url), "utf8"); const b = s.slice(s.indexOf("export const EVID"), s.indexOf("let cur"));
export const EV_IDS = [...b.matchAll(/^  (\w+): \{ head/gm)].map((m) => m[1]);
