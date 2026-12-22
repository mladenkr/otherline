# OTHERLINE — DEAD AIR, Chapter 0: production report
**SPOILERS THROUGHOUT.** Version 1.0.1. Play the chapter before reading this.

Fuller sources: [design record](../../docs/DESIGN.md), [balance](../../docs/BALANCE.md), [raw simulation output](../../docs/balance-raw.txt), [complete branching script](SCRIPT.txt), [art inventory with briefs](../../content/art-manifest.json).

## 1. True timeline

| When | What happened |
|---|---|
| 1987 | After three people walk off Platform 04 in one winter, the city starts the Homeward Calling Service. If you linger after the last train, the nearest phone rings and a voice you know tells you to come home. It saves lives. |
| Autumn 1992 | A relief train is added for people who still won't go. Haru Kurose, 19, sorts calls at night. On the first trial Mr. Sudo boards; the service writes "arrived" and never checks where. |
| Same week | The service has learned the four rings Haru and Rei use for "come and let me in". It rings Rei. She is angry with Haru and stays in bed. She has believed for seven years that she left him outside. |
| Two nights later | Haru suspends the train until 99.09.09, the programmers' way of typing "never". He attaches a spoken warning for whoever answers if it ever runs again: don't let her board, the one with the key. Then he is gone. The chapter does not say where. |
| 7 Sept 1999 | Midori's date migration makes "never" a real Thursday. A trial run is due the night before. |
| 8 Sept, 00:17 | The service calls its open cases near Platform 04: Mr. Onodera and Rei. |
| 01:17 | The train needs one passenger to be certified for 31 platforms. It leaves empty and lapses. |
| 05:02 | The phone rings four times. In the coin return is a freshly cut copy of the only key. |

**The reversal:** Rei hears a warning *to* her about a stranger. It was a warning to a stranger about *her*.
**Left open on purpose:** where Haru is, and who had hands to put the key there.

## 2. Branching script

    opening → call → [Ticket Punch] → aftermath → SHARE / KEEP → reward
      → EXCHANGE (cord puzzle → [Choir] → file card)  or  CROSSING (relay puzzle → [Hound] → trip log)
      → reward → booth: sit, remove a card, or copy a card → arrival → [Last Conductor] → end of the tape
      → BROADCAST / ERASE → first light → coin return

| Choice | In play | In the story |
|---|---|---|
| Share the tape | Toba's ticket halves the Conductor's first Tickets call | Toba works out who the passenger is and tells Rei |
| Keep it | Haru's warning silences one call on turn 1 of the finale | Rei works it out alone; Toba's own secret comes out too late |
| Exchange | Conductor starts with 8 less signal | Haru's handwriting on the order |
| Crossing | ALL ABOARD is 6 weaker | What happened to the man who boarded |
| Broadcast | – | The city is warned; the voices stay on file and Haru's becomes public |
| Erase | – | Nobody can be lured again; 212 last recordings are lost, his among them |

### One decision, before and after
Share or keep, measured with the same seed, 30 steps, and no cards played for three turns of the finale:

| | Start | After turn 1 | After turn 2 | After turn 3 |
|---|---|---|---|---|
| Shared | 30 | 22 | **16** (Tickets lands for 6 instead of 12) | 4 |
| Kept | 30 | **26** (one of two calls silenced) | 14 | 2 |

Sharing protects the second turn and keeping protects the first, so they favour different opening recordings.

## 3. Rules and encounters
**Goal:** bring the enemy's Signal to 0 before Rei runs out of Steps (30 at most, carried between fights).
Three moves a turn, five cards drawn, hand limit eight. **Play** acts on NOW. **Record** acts, stronger, at the start of next turn. Recording adds 1 Hiss; recording when Hiss is already 2 makes the machine HOWL: the tape still works, Rei loses 4 steps, Hiss clears. End a turn with an empty machine and you lose 1 Hiss and draw 1 extra card.

| Enemy | Signal | Calls, in order | Its question |
|---|---|---|---|
| Ticket Punch | 36 | 6 · 4×2 · PUNCH 15 · 3 | Can you answer what's next? |
| Choir of Receivers | 52 | 4×voices · 3×voices · CHORUS 6×voices | Is this recording worth being heard? Loaded machine: +1 voice. Empty: −1. Between 2 and 5. |
| Glass Hound | 50 | 7 · 5×2 · LUNGE 19 | Can you commit early? On LUNGE, Brace played now counts half; taped Brace counts in full. |
| The Last Conductor | 84 | 4×2 · 12 · 4×3 · ALL ABOARD 22 | He repeats your last *played* card. A Cut becomes an extra call of 5; a Brace gives him back 5 signal. He can't hear tapes. |

The effects resolve one at a time, so nothing is simultaneous. A lethal tape wins at once. A Howl can lose the fight before its tape matters.
After a defeat: rewind with the same draws, or leave. From the second defeat you can also rewind with 8 more steps, up to 30. Before the boss you can go back to the booth instead.

## 4. Tactical examples
Average steps left at the end of the fight over 24 reshuffles. Each is an automated test.

| Position | Without recording | Recording | Right answer |
|---|---|---|---|
| Hound, 21 signal left, LUNGE now | **19.0** | 2.0 | Play now and finish it |
| Hound, LUNGE of 19 is next | 2.9 | **20.2** | Record |
| Choir about to sing CHORUS | **21.2** | 6.0 | Leave the machine empty |

## 5. Balance
1,000 matched seeds for each strategy and route, rerun on this version with the same results.

| Strategy | Clears via Exchange | Clears via Crossing |
|---|---|---|
| Always attack, never record | 1.0% | 0.0% |
| Plan, but never record | 78.9% | 82.4% |
| Record whenever possible | 48.4% | 84.9% |
| Plan and record by forecast | 93.2% | 96.3% |

- These are bots looking one turn ahead. They show that the rules reward planning, not how hard a person will find it.
- Recording at every chance is punished by the Choir and only mildly by the Hound. The Crossing route is therefore kinder to a player who over-records.
- Most losses happen at the Conductor. Pure attack nearly always loses there.
- Turn counts, damage, recordings, howls and rewards per strategy are in the raw output.

## 6. Art and cost
All generated art is Meta Muse Image 2 through Magnific, at a quoted and charged 10 credits per 2K image.

| | |
|---|---|
| Authorised | 1,000 credits |
| Spent | **630** on 63 images |
| In the game | 52: Rei 9, Midori 6, Toba 4, Onodera 2, opponents 4, backgrounds 8 (one is the title), cards 12, story illustrations 7 |
| Replaced | 11, from ten assets |
| Refused by the service, not charged | 4 requests |
| Unspent | 370 |

Main reasons for replacing: a peaked-cap badge that looked military, a card figure too close to an existing character, strangers on cards that should show Rei, two keys where the story depends on there being one, a missing staff gate, the wrong room for the erase scene.
Cutting out, cropping and colour separation were done locally without generation. Interface, logo, evidence cards, music and effects are code.

## 7. Tests on version 1.0.1
1.0.1 adds background art loading and a tab icon to 1.0.0. Story, rules, layout and art are unchanged, so the captures, recording, reload check and balance figures from 1.0.0 still apply.
Playthroughs ran half on the unpacked archive with networking off, half on the public address without a login.

| Check | Result |
|---|---|
| Automated tests (rules, story, tactics) | 36 of 36 pass |
| Full playthroughs | All eight share/keep × route × ending combinations reach their ending with no errors; four in Firefox and four in Chromium |
| Sizes | 1920×1080 and 1280×720, no card text overflow, no page scrolling |
| Reload mid-fight | State restored exactly |
| Double-click on Play or Record | Acts once |
| Defeat and steadied retry | Works; the retry adds 8 steps, up to 30 |
| Network | No web addresses in the game files except the SVG format name |
| Slow connection (10 Mbit/s) | Before 1.0.1 pictures were late for 1.5 s in 45 s of play; now 0 |
| Local server | Answers on 127.0.0.1 only |
| Sound | Recorded from the game: average −21.5 dB, peak −4 dB, no clipping |

On an earlier build one playthrough logged a failed image load. The test's own page reload had interrupted it. A separate check with 12 forced reloads produced the same error only during reloads.

Everything here was played by scripts. I know of no person who has played this build.

## 8. Self-review
Read through both routes as a player. This is the author's opinion, not a playtest.

- **Weakest transition:** from Haru's last words straight into the final choice, which used to explain the reel, the 212 calls and the single pass all at once. *Fixed:* the booth now introduces the reel twenty minutes earlier, over coffee. It is still the sharpest turn from feeling to rules in the chapter.
- **Least convincing line:** Midori calling out the Choir's rule as though she had already seen it. *Fixed:* she now guesses it. Her matching line to Rei about the Conductor ("It's only ever the last thing you did") still sounds like a tutorial. I kept it because that rule must be understood before the fight.
- **Most repetitive turn:** against the Choir. "Hold the Rail, Isolate, Isolate" is 24% of a planning bot's turns there (150 fights), and 39% of turns use only those two starter cards. The equivalent figure for the Conductor is 5%. *Not changed:* restraint is what that fight teaches, and it lasts about five turns. If players are bored anywhere, I expect it here.

## 9. Creative risks
1. The central clue is a sentence the player will probably misread, and it is said in the first minutes.
2. The villain is a public service that worked. Nobody in the chapter is evil.
3. A fight where the best move is often to leave your main tool unused.
4. Both endings cost something, and neither is marked as better.
5. The last image breaks the story's own rule that only sound travels down the line, on purpose.

## 10. What changed after testing
- "Always record" was as good as thinking. Hiss capacity went from 3 to 2, the Choir got a floor of two voices, and the bot was fixed because it had been dodging its own rule.
- The music was too quiet and was raised to about −20 to −25 LUFS.
- Rei's closing thoughts contradicted the reveal and were rewritten.
- With real art in place, the fight screen was laid out again: heads were cropped and step counts unreadable. Later a readout was found covering Haru's face in his only illustration, and choices overlapped Midori's radio portrait.

## 11. Still needs people
- Do first-time players understand Record by the third turn?
- Do they misread the warning as intended, or guess it is Rei at once? Too early costs the booth scene; too late costs the clue trail.
- Is the first loss to the Conductor fair, or a wall?
- Is 30–40 minutes right? It comes from 2,900–3,300 words and about 15 turns.
- Does the synthesised sound carry the mood?
