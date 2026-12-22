import { build } from "esbuild"; import fs from "node:fs"; import path from "node:path";
const { compile } = await import("../src/story/compile.ts"); const d = "content/script/";
const script = compile(fs.readdirSync(d).filter((f) => f.endsWith(".scene")).sort().map((f) => fs.readFileSync(d + f, "utf8")));
fs.rmSync("dist", { recursive: true, force: true }); fs.mkdirSync("dist/art", { recursive: true }); fs.mkdirSync("dist/fonts");
const art = fs.existsSync("public/art") ? fs.readdirSync("public/art").filter((f) => f.endsWith(".webp")) : []; for (const f of art) fs.copyFileSync("public/art/" + f, "dist/art/" + f);
const F = [["Dela Gothic One", "dela-gothic-one", "latin", 400], ["Barlow Condensed", "barlow-condensed", "latin", 500], ["Barlow Condensed", "barlow-condensed", "latin", 600], ["Barlow Condensed", "barlow-condensed", "latin", 700], ["Zen Kaku Gothic New", "zen-kaku-gothic-new", "latin", 500], ["Zen Kaku Gothic New", "zen-kaku-gothic-new", "latin", 700]];
let css = ""; for (const [n, p, s, w] of F) { const f = `${p}-${s}-${w}-normal.woff2`; fs.copyFileSync(`node_modules/@fontsource/${p}/files/${f}`, "dist/fonts/" + f); css += `@font-face{font-family:"${n}";font-weight:${w};src:url("fonts/${f}") format("woff2");font-display:block}\n`; }
for (const p of new Set(F.map((x) => x[1]))) fs.copyFileSync(`node_modules/@fontsource/${p}/LICENSE`, `dist/fonts/${p}-LICENSE.txt`);
const pcs = {}; for (const [k, v] of Object.entries(script)) v.forEach((n, i) => { if (n.t === "battle") pcs[n.enemy] = [k, i]; }); fs.mkdirSync("private", { recursive: true }); fs.writeFileSync("private/pcs.json", JSON.stringify(pcs));
fs.writeFileSync("dist/game.css", css + fs.readFileSync("src/style.css", "utf8")); fs.copyFileSync("src/index.html", "dist/index.html");
const r = await build({ entryPoints: ["src/main.ts"], bundle: true, minify: true, format: "iife", target: "es2022", outfile: "dist/game.js", define: { __ART__: JSON.stringify(art), __SCRIPT__: JSON.stringify(script) }, metafile: true, logLevel: "warning" });
console.log("built", Object.values(r.metafile.outputs)[0].bytes, "bytes js,", art.length, "art files", path.resolve("dist"));
