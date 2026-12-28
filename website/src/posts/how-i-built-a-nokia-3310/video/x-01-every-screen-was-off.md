# x-01: Every screen was off

## Moment

M5, from "The indestructible Nokia 3310":

> Once everything had been processed, we ended up with more than 3,000 captures. I compared my hand-drawn screens with the relevant captures. Every single one I drew was off.

## First frame

The standby screen split down the middle, the version recreated from screenshots on the left and the firmware's capture on the right, with every pixel that differs marked in the site's signal colour, under the line "Every screen I recreated was off."

## Shots

Frame 1080×1350, 14 s, muted, 60 fps. "Recreated" and "Captured" label the two sides throughout.

| t (s) | visual                                                        | source                                                                 | on-screen text                    | motion                                         |
| ----- | ------------------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------- | ---------------------------------------------- |
| 0–2   | Standby, half recreated and half captured, differences marked | diff overlay on the Standby comparison, divider at 50 %                | Every screen I recreated was off. | hold                                           |
| 2–6   | Standby, wiping from recreated to captured                    | `figure:ManualVsGolden` data, Standby, divider from 100 % to 0 %       | Recreated from screenshots        | divider sweeps right to left                   |
| 6–8   | Standby with differences marked                               | diff overlay, divider at 50 %                                          | Recreated from screenshots        | marked pixels blink once                       |
| 8–12  | Messages menu, wiping from recreated to captured              | `figure:ManualVsGolden` data, Messages menu, divider from 100 % to 0 % | vs. the original firmware         | divider sweeps right to left                   |
| 12–14 | Messages menu with differences marked                         | diff overlay, divider at 50 %                                          | Every screen I recreated was off. | cut back to the first frame; the loop restarts |

## Post copy

I recreated the Nokia 3310's screens from screenshots. Then I found a dump of the original firmware and ran it in an emulator to see what the phone really drew.

Every single one of mine was off.

**Reply:** Agents recorded more than 3,000 captures from the original firmware. Here's how that worked: https://heywood.dev/writing/how-i-built-a-nokia-3310

## Alt text

Two Nokia 3310 screens, standby and the Messages menu. A divider wipes each one from a version recreated from screenshots to the version the original firmware draws. The pixels that differ are highlighted on both.

## Production

Built: [x-01-every-screen-was-off.tsx](x-01-every-screen-was-off.tsx). Record it with
`mise exec -- vp run website#record how-i-built-a-nokia-3310/x-01-every-screen-was-off`.

The clip draws the figure's own pixels (`manual-vs-golden.ts`). While the differences are marked, the
pixels that match are darkened, because the signal colour alone is hard to see on the LCD's green.
