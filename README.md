# OTHERLINE — DEAD AIR
Chapter 0: The Fourth Ring. Desktop browsers and offline Linux.

**Play: https://otherline-dead-air.vercel.app** (desktop, with sound, about 30–40 minutes)

Play before browsing: this repository contains the full script and both endings.

    npm ci                   # build tools only; Node 22.18 or newer
    npm run build            # writes dist/ ; open dist/index.html
    npm test                 # rules, story and tactics
    node tools/package.mjs   # writes release/otherline-dead-air-<version>-linux.tar.gz

Browser checks need Playwright's Chromium and Firefox. They use the build in `dist/`, or any other through `DIST=path/to/index.html`:

    node tests/browser.mjs chromium exchange share broadcast   # a full playthrough
    DIST=https://… node tests/browser.mjs chromium exchange share broadcast   # the same on a deployed address
    node tests/slow.mjs URL 10                                 # art arriving late on a 10 Mbit/s line
    node tests/screens.mjs OUT 1280x720                        # menus, full hand, defeat
    node tests/stills.mjs OUT 1920x1080                        # story illustrations
    node tools/record.mjs OUT.mp4                              # gameplay with sound; needs ffmpeg

Text is in `content/script`, cards and fights in `content/*.json`, rules in `src/engine`, art in `public/art`.
Pushing to `main` deploys to Vercel. `docs/`, `content/` and `review/spoilers/` contain spoilers. `review/index.html` does not.
