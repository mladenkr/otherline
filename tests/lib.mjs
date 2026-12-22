import { chromium } from "playwright-core"; import fs from "node:fs"; import path from "node:path";
export async function open(w = 1920, h = 1080) {
  const root = path.join(process.env.HOME, ".cache/ms-playwright"), d = fs.readdirSync(root).find((x) => x === "chromium-1259"); const exe = ["chrome-linux", "chrome-linux64"].map((x) => path.join(root, d, x, "chrome")).find(fs.existsSync);
  const b = await chromium.launch({ headless: true, executablePath: exe }); const p = await (await b.newContext({ viewport: { width: w, height: h }, offline: true })).newPage(); p.setDefaultTimeout(5000); const errs = []; p.on("pageerror", (e) => errs.push(String(e)));
  await p.goto("file://" + path.resolve(process.env.DIST ?? "dist/index.html") + "#test"); await p.waitForSelector(".splash"); await p.waitForTimeout(300); await p.keyboard.press("Enter"); await p.waitForSelector(".title nav"); return { b, p, errs };
}
