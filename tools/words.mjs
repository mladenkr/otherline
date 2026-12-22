import fs from "node:fs";
// quick structural count; real route counts come from tools/routes.ts
let n=0; for (const f of fs.readdirSync("content/script").filter(f=>f.endsWith(".scene"))) { const w=fs.readFileSync("content/script/"+f,"utf8").split("\n").filter(l=>/^[a-z]{2}\.\d+ /.test(l)).map(l=>l.split("|").slice(1).join("|")).join(" ").split(/\s+/).length; console.log(f,w); n+=w;} console.log("total",n);
