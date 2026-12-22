import fs from "node:fs"; import { execFileSync as run } from "node:child_process";
const v = JSON.parse(fs.readFileSync("package.json")).version, n = `otherline-dead-air-${v}-linux`; fs.rmSync("release/" + n, { recursive: true, force: true }); fs.mkdirSync("release/" + n, { recursive: true }); fs.cpSync("dist", `release/${n}/game`, { recursive: true });
fs.writeFileSync(`release/${n}/play.sh`, `#!/bin/sh
# Opens the game. No installation and no network needed.
#   ./play.sh           open the page directly in your default browser
#   ./play.sh --serve   serve it on this computer only (127.0.0.1); needs python3
cd "$(dirname "$0")/game" || exit 1
if [ "$1" = "--serve" ]; then
  PORT="\${2:-8417}"
  command -v python3 >/dev/null || { echo "python3 is needed for --serve. Run ./play.sh instead."; exit 1; }
  echo "Playing at http://127.0.0.1:$PORT  (Ctrl+C to stop)"
  (sleep 1; xdg-open "http://127.0.0.1:$PORT" >/dev/null 2>&1) &
  exec python3 -m http.server "$PORT" --bind 127.0.0.1
fi
xdg-open "$PWD/index.html" 2>/dev/null || echo "Open this file in Firefox or Chromium: $PWD/index.html"
`); fs.chmodSync(`release/${n}/play.sh`, 0o755);
fs.writeFileSync(`release/${n}/README.txt`, `OTHERLINE — DEAD AIR\nChapter 0: The Fourth Ring\n\nTo play:  ./play.sh      (or open game/index.html in Firefox or Chromium)\nIf your browser blocks saving for local files:  ./play.sh --serve   (needs python3)\n\nDesktop, 1280x720 or larger. Works offline.\n\nStory:   Enter/Space/click advance · A auto · S skip · L log · Esc menu\nFights:  1-8 pick a card · P play · R record · E eject · T end turn · D deck · Esc cancel\n\nSaves live in the browser you play in. The two ways of starting keep separate saves.\nFonts are under the SIL Open Font License; see game/fonts.\n`);
run("tar", ["czf", `release/${n}.tar.gz`, "-C", "release", n]); console.log(`release/${n}.tar.gz`, (fs.statSync(`release/${n}.tar.gz`).size / 1e6).toFixed(2), "MB");
