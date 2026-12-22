import { fit, $ } from "./ui/dom.ts"; import { splash, applyLook, title, begin, leaveScreen } from "./ui/menus.ts"; import { play, C } from "./ui/story.ts"; import { newCampaign, loadSlot, type Campaign } from "./state.ts"; import * as audio from "./audio/audio.ts";
addEventListener("resize", fit); fit(); applyLook(); addEventListener("pointerdown", () => audio.initAudio(), { capture: true }); addEventListener("keydown", () => audio.initAudio(), { capture: true });
addEventListener("contextmenu", (e) => { if ((e.target as HTMLElement).closest("#stage")) e.preventDefault(); });
// Test handle, present only when the page is opened with #test. It drives the same public functions a player reaches.
if (location.hash.startsWith("#test")) (window as any).__ol = { begin, title, get c() { return C; }, load: loadSlot, jump: (p: Partial<Campaign>) => { leaveScreen(); return void play({ ...newCampaign(7), ...p }); }, captureStream: audio.captureStream, audio };
void document.fonts.ready.then(() => splash()); void $;
