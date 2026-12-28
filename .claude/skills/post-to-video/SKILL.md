---
name: post-to-video
description: Turn a blog post in website/src/posts into short-form videos, visual posts for X and talking-head reels for Instagram, planned and scripted from the post itself.
disable-model-invocation: true
argument-hint: "<post-slug> [x|instagram] [moment ids to make]"
---

# Post to video

A post is the single source of truth. Every video is cut from it: each claim, number, quote and visual on screen traces back to a line or figure in the post. A video that needs something the post does not say is a sign the post is missing it; raise that with Lachlan instead of inventing it.

Everything a post's videos need lives beside it, in `website/src/posts/<slug>/video/`:

```
video/
  brief.md                 source map and slate (step 2 and 3)
  x-<NN>-<name>.md         one storyboard per X post        (x.md)
  x-<NN>-<name>.tsx        the clip that films it           (x.md)
  reel-<NN>-<name>.md      one script per Instagram reel    (instagram.md)
```

Rerunning the skill updates these files in place. Keep Lachlan's edits to them; when the post has changed since a file was written, say which lines in it are now stale.

## 1. Read the post

Read `post.mdx` in full, including frontmatter, footnotes and every imported component. For each figure, open its component and note what it shows, whether it moves on its own, plays on scroll or waits for input, and which props or state set what it shows. Note the live routes the post links to (`/experiments/...`, `/games/...`); they can be recorded too.

Done when you can say, for every import in the post, what a viewer would see if it were recorded.

## 2. Map the source

Write the **source map** at the top of `brief.md`:

- **Thesis**: the post's argument in one sentence, in Lachlan's words where the post has them.
- **Moments**: numbered `M1`, `M2`… A moment is one self-contained idea a stranger could follow without the rest of the post. For each, record:
  - _kind_: `story`, `claim`, `number`, `before-after`, `demo` or `turn` (the line where the post changes its mind)
  - _source_: the exact lines quoted from the post, with their heading
  - _visual_: the figure, image or route that shows it, or `none`
  - _hook_: the one sentence that would make someone stop scrolling, built from the moment and not added to it

Done when every `##` section of the post has at least one moment or a one-line reason it has none.

## 3. Build the slate

Assign each moment to a platform:

- A moment whose _visual_ carries the idea (a number, a chart, a before-after, a demo) goes to **X**.
- A moment that needs a person to say it (a story, an opinion, a turn) goes to **Instagram**.
- A moment that is both can go to both. On Instagram it uses the split-screen format in `series.md`, and the X recording is reused for its top half.

Write the slate under the source map as a table: id, platform, working title, moment(s), hook. Order it by strength of hook.

Then show Lachlan the slate and stop. Which videos to make is his call. When the arguments already name the platform or the moments, skip the stop and make those.

## 4. Make each chosen video

- **X**: follow [x.md](x.md).
- **Instagram**: follow [instagram.md](instagram.md), which reads the series format in [series.md](series.md).

Use the `write-good` skill for every line of copy a viewer reads or hears: captions, on-screen text and spoken lines. Use the `dataviz` skill for any chart that does not already exist as a figure.

## 5. Check against the post

For each file written, check every claim, number, date and quote against the post. Fix any that do not match, and flag any that cannot be traced to a line in the post. Hooks in the slate and on-screen labels count as claims. Check that each figure shows what the text over it says, by reading the figure's data and not only its caption.

For each storyboard, read the component's input handlers and confirm the listed keys or clicks produce the described motion. For each script, count the words in every beat and confirm they fit its slot at 2.5 words a second.

List every source that does not exist yet (a new motion graphic, a figure state that needs a prop, a recording) under **To build** in `brief.md`, one line each.

Done when every on-screen and spoken fact has a matching line in the post, and **To build** names everything that must be built before filming or recording.
