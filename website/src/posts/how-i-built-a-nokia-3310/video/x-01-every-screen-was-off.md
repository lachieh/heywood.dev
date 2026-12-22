# x-01: Every screen was off

## Moment

M5, from "The indestructible Nokia 3310":

> Once everything had been processed, we ended up with more than 3,000 captures. I compared my hand-drawn screens with the relevant captures. Every single one I drew was off.

## First frame

The standby screen split down the middle, the version recreated from screenshots on the left and the firmware's capture on the right, with every pixel that differs marked in the site's signal colour, under the line "Every screen I drew was off."

## Shots

Frame 1080×1350, 14 s, muted, 60 fps.

| t (s) | visual                                                        | source                                                                                                                                  | on-screen text                                   | motion                                         |
| ----- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------- |
| 0–2   | Standby, half recreated and half captured, differences marked | `new:` diff overlay on ManualVsGolden's Standby comparison, divider at 50 %                                                             | Every screen I drew was off.                     | hold                                           |
| 2–6   | Standby, wiping from recreated to captured                    | `route:/writing/how-i-built-a-nokia-3310 → scroll to ManualVsGolden, Standby slide, focus slider, End, then ArrowLeft to Home over 4 s` | Recreated ← → Captured (the figure's own labels) | divider sweeps right to left                   |
| 6–8   | Standby with differences marked                               | `new:` diff overlay, divider at 50 %                                                                                                    | Recreated from screenshots                       | marked pixels blink once                       |
| 8–12  | Messages menu, wiping from recreated to captured              | `route:` same page, next slide ("Messages menu"), End, then ArrowLeft to Home over 4 s                                                  | vs. the original firmware                        | divider sweeps right to left                   |
| 12–14 | Messages menu with differences marked                         | `new:` diff overlay, divider at 50 %                                                                                                    | Every screen I drew was off.                     | cut back to the first frame; the loop restarts |

## Post copy

I recreated the Nokia 3310's screens by hand from screenshots. Then I found a dump of the original firmware and ran it in an emulator to see what the phone really drew.

Every single one of mine was off.

**Reply:** Agents recorded more than 3,000 captures from the original firmware. Here's how that worked: https://heywood.dev/writing/how-i-built-a-nokia-3310

## Alt text

Two Nokia 3310 screens, standby and the Messages menu. A divider wipes each one from a version recreated from screenshots to the version the original firmware draws. The pixels that differ are highlighted on both.

## Production

| source                                    | status   | note                                                                                                                 |
| ----------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------- |
| ManualVsGolden wipe, Standby and Messages | ready    | recorded by driving the page with the slider's keys; the figure has no fixed-size recording mode yet                 |
| diff overlay                              | to build | the figure has the manual and captured pixels (`manual-vs-golden.ts`), but no view that marks the pixels that differ |
| 1080×1350 frame around the figure         | to build | the figure recording mode in `brief.md`                                                                              |
