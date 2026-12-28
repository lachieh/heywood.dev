# The Instagram series

This file defines the series. Lachlan owns it: when he changes the format, he changes it here, and every reel written afterwards follows it. Scripts follow it exactly. Every episode looks and sounds the same, so the series is recognisable from a single frame.

## Look

- **The LCD is the brand.** Titles, the beat cards and the sign-off appear as text on the Nokia 3310's 84×48 LCD, in its pixel font (rendered with `packages/phone-screen`), scaled up with hard pixel edges. Burned-in captions use the same pixel font, white on a dark bar.
- **One standing setup.** The same seat, background, framing (chest up, eyes on the upper third line) and light every episode. Record its details here once it is settled.
- **Cuts on beats.** A hard cut at each beat boundary, punching in about 10 % for emphasis on the beat that carries the idea. No transitions.

## Voice

Lachlan talking to one engineer he respects: direct, first person and specific, with dry humour where the post has it. He says what happened and what he took from it. Every takeaway is one sentence the viewer could repeat.

## Formats

Each episode uses one of these. `post-to-video` picks the format from the moment's kind in `brief.md`.

### A. One idea (default: `story`, `claim`, `turn`)

Talking head, full frame.

| beat     | length | what happens                                                                                                              |
| -------- | ------ | ------------------------------------------------------------------------------------------------------------------------- |
| Hook     | 0–3 s  | One sentence that sounds wrong or surprising, stated before any context. The LCD title card is on screen for the same 3 s |
| Context  | ~10 s  | The specific moment: when, where, what he was doing                                                                       |
| Tension  | ~15 s  | What went wrong or what didn't fit. The honest part                                                                       |
| Takeaway | ~10 s  | The rule he took away, one sentence, also shown on the LCD                                                                |
| Sign-off | 3 s    | The LCD shows `heywood.dev`; he says the series line with the 🤏 gesture                                                  |

### B. Show the thing (default: `demo`, `before-after`, `number`)

Split screen. The artifact fills the top half (the X recording of the same moment, when there is one) and Lachlan is in the bottom half. Same beats as A, but the visual leads: Context shows the artifact working and Tension shows the detail that matters, with Lachlan pointing to it.

### C. The phone talks back (occasional special)

Format A with a rendered 3310 in the lower corner. The phone's LCD shows the hook, then replies with the turn as a line of its own. Use it for at most one episode in five; it takes the most editing.

## Series line

Lachlan says this at every sign-off, word for word, in 3 s (faster than the 2.5 words a second used for the other beats):

> I'm not artificial and I'm only a little bit intelligence 🤏, follow me

"A little bit intelligence" is the joke, so scripts and captions keep it as written. The 🤏 is a pinch gesture he makes to camera on "a little bit".
