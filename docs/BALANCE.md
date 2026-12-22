# Balance and tactical evidence (spoilers)
Reproduce: `node tools/sim.ts 1000 random` (about 35 s on 12 cores), `node --test tests/tactics.test.ts`. Raw output: `docs/balance-raw.txt`.

## What the prototype changed
1. First pass: "record whenever possible" matched the forecast-aware bot (90–95%). Part of that was a bot that dodged its own rule by spending its moves first; fixed.
2. Hiss capacity went from 3 to 2, a Howl from 5 steps to 4, and a Howl now clears all Hiss, so taking one can be a plan.
3. The Choir started too weak when ignored: voices now start at 3 and never fall below 2.
4. Conductor signal 88 → 84, ALL ABOARD 24 → 22. Loopback raised.

## Chapter clear rate, 1,000 matched seeds, random rewards
| Strategy | Exchange | Crossing |
|---|---|---|
| Immediate offense: highest Cut first, never records; ties leftmost | 1.0% | 0.0% |
| No recording, otherwise plans | 78.9% | 82.4% |
| Records first every turn it legally can | 48.4% | 84.9% |
| Forecast-aware | 93.2% | 96.3% |

Median turns, aware: Ticket 3, Choir 5, Hound 4, Conductor 6–7. Median and p10/p90 for all cells are in the raw file.
No strategy falls back illegally: when its preferred action is unavailable it plays the best legal one, or ends the turn.

## Three positions
Restricted for one turn, then all branches played by the same bot over 24 re-shuffled draws. Figures are average steps left at the end of the fight.

| Position | No recording | Recording | Best |
|---|---|---|---|
| Hound, seed 1, turn 3. 21 signal left, LUNGE now | **19.0**, wins this turn | 2.0 | Play now |
| Hound, seed 6, turn 2. LUNGE of 19 is NEXT | 2.9 | **20.2** | Record |
| Choir, seed 3, turn 3. CHORUS now, cannot be finished this turn | **21.2** | 6.0 | Leave it empty |

## Worked two turns (tests "record…", "listen…")
Ticket Punch, signal 36, 30 steps. Turn 1, NOW Clip 6, NEXT Clip-clip 4×2. Record Isolate: moves 3→2, Hiss 0→1, signal still 36. Play Hold the Rail: Brace 6. End: 6 − 6 = 0 steps lost. Turn 2: the tape plays before the draw, 36 − 10 = 26.

## Repetition (`node tools/repeat.ts 150`)
The planning bot's most common turn: Ticket Punch 24%, Choir 24%, Hound 17%, Conductor 6%. Turns using only Isolate and Hold the Rail: 36%, 39%, 24%, 5%. The Choir is the one to watch: it lasts longest among the first three.

## Blind spots
The bots plan one turn deep and value steps against signal with fixed weights. They choose rewards at random. They do not get tired, misread a panel or panic. Clear rates describe the rules, not how hard a person will find it. Pure aggression loses to the Conductor almost every time; whether first-time players find that fair needs human testing. After a second defeat the game offers the same fight with 8 more steps.
