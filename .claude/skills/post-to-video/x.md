# X: visual posts

An X post is a short, silent, looping video that shows one idea. People watch it muted in a feed and decide within the first second, so:

- **The first frame is the payoff.** It works as a still image: the chart at its peak, the diff with the error lit up. The motion afterwards explains how it got there.
- **One idea per post.** If the storyboard needs two captions to explain itself, it is two posts.
- **Muted by default.** All meaning sits on screen. Sound is a bonus, used only when the moment is about sound (and then the first frame says "sound on").
- **It loops.** The last frame cuts cleanly back to the first.

## Format

| Setting    | Default                                                                         |
| ---------- | ------------------------------------------------------------------------------- |
| Frame      | 1080×1350 (4:5). Use 1080×1080 for a square subject, 1920×1080 for wide charts  |
| Length     | 6–20 s; up to 45 s for a demo                                                   |
| Frame rate | 60 fps for screen and figure recordings, so pixel motion stays crisp            |
| Text       | burned in, at least 48 px tall at 1080 wide, inside a 60 px margin              |
| Look       | the site's own tokens and fonts (`packages/ui`), so a clip reads as heywood.dev |

## Storyboard file

Write `video/x-<NN>-<name>.md` with these sections:

1. **Moment**: its id from `brief.md` and the quoted lines.
2. **First frame**: one sentence describing the still that makes someone stop.
3. **Shots**: a table, one row per shot:

   | t (s) | visual | source | on-screen text | motion |
   | ----- | ------ | ------ | -------------- | ------ |

   _source_ is one of:
   - `figure:<Component> {props}` for a figure from the post, with the props or state that put it on the right frame
   - `route:<path> → <actions>` for a recording of a live page, with the keys or clicks to perform. The recorder films clips, not site pages, so mark these `to build`
   - `image:<file>` for an image from the post
   - `new:<description>` for a graphic that does not exist yet

   The times add up to the length, and the last row says how it loops.

4. **Post copy**: the post text, at most 280 characters, which adds what the video leaves out instead of repeating it. Put the link to the post in a reply to the post, not in the post itself.
5. **Alt text**: what the video shows, for someone who cannot see it.
6. **Production**: each source in the shot table, marked `ready` (a clip can draw it from what the post has) or `to build` (with what needs building). Copy each `to build` line into **To build** in `brief.md`.

Done when someone with only this file and the repo could build every shot without asking a question.

## Clip

Build the storyboard as `video/x-<NN>-<name>.tsx`, following "Video" in `website/README.md`. `x-01-every-screen-was-off.tsx` in `how-i-built-a-nokia-3310` is the worked example. Reuse the post's figures and their data, so a clip changes when the post does.

Record it, then look at frames from the middle of every shot and the last frame, not only the first. Replace the storyboard's **Production** section with the record command, and correct any shot the clip draws differently.

Done when the video matches the shot table, every text is inside the margin, and the last frame cuts cleanly to the first.
