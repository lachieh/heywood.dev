# Instagram: talking-head reels

A reel is Lachlan on camera, saying one idea from the post in the structure of the series. The series format (its structure, voice, look and sign-off) is defined in [series.md](series.md). Read it first and follow it exactly. A reel is recognisable as part of the series because every episode repeats that structure.

## Format

| Setting   | Default                                                                                                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Frame     | 1080×1920 (9:16), 30 fps                                                                                                                         |
| Length    | 30–60 s. At about 2.5 spoken words a second, that is 75–150 words of script                                                                      |
| Safe zone | text and faces inside the middle of the frame: clear of the top 220 px, the bottom 420 px and the right 140 px, where the app draws its controls |
| Captions  | burned in, every spoken word, in the series caption style                                                                                        |
| Cover     | a frame with the episode title, which still reads when cropped to 3:4 on the profile grid                                                        |

## Turning written lines into spoken ones

The post was written to be read; the reel is heard once, at speed. Rewrite each line for the ear:

- One idea per sentence, with the subject first. Split any sentence that needs a breath in the middle.
- Contractions and everyday words, as Lachlan talks. Keep his phrases from the post where they already sound spoken.
- Make each number concrete and say it once ("twelve phones", not "a dozen devices").
- Replace a reference to a figure ("as the graph shows") with what it shows, or put the figure on screen at that moment.
- Read every line aloud at speaking pace. Rewrite any line you stumble on.

## Script file

Write `video/reel-<NN>-<name>.md` with these sections:

1. **Episode**: series format used (from `series.md`), episode title, moment id(s) from `brief.md`.
2. **Script**: a table, one row per beat of the series structure:

   | beat | t (s) | spoken | on-screen text | visual / cut |
   | ---- | ----- | ------ | -------------- | ------------ |

   _spoken_ is the exact words. _visual / cut_ names the camera framing or, for split-screen and B-roll, the source in the same form as `x.md` (`figure:`, `route:`, `image:`, `new:`). The beat times follow the word count at 2.5 words a second.

3. **Caption**: the Instagram caption. The first line works alone, before "more". Then two or three lines adding something the video leaves out, then "Full post: link in bio" and 3–5 specific hashtags.
4. **Cover**: the cover frame and its title text.
5. **Shoot notes**: anything specific to this episode beyond the standing setup in `series.md`, such as a prop or a screen that needs to be visible. Copy every `new:` source into **To build** in `brief.md`.

Done when Lachlan can read the script straight to camera in one take, and every beat matches a beat in the series structure.
