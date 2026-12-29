<div align="center">

  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/logo-dark.svg">
    <img src="docs/readme/logo-light.svg" width="112" alt="OooOo">
  </picture>

  <h1>OooOo</h1>

  An interface built around an agent you can see. One big dot, two small dots, one ink.

  [Play with it in your browser](https://aiz.ink/pub/KZahqoH7Xg5_pO6IMPykqskb/) · [中文](README.zh.md)

  <picture>
    <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/readme/states-dark.png">
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/states-light.png">
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/states-dark.gif">
    <img src="docs/readme/states-light.gif" width="600" alt="OooOo waves, listens, thinks, has an idea, types, sends out helpers, reads, juggles its hands, gets snowed on, shakes it off, opens an umbrella, watches fireworks, dozes off and stretches.">
  </picture>

  <sub>One take, fourteen motion files. There are no cuts or fades: each motion starts from wherever the last one left it.</sub>

</div>

## The idea

In most agent apps, the interface is a chat window and the agent is the text inside it. OooOo starts from the agent. It has a body and a place on the screen, and it is the one you deal with. The chat area is still there, as the place where it shows you information.

So when something has to happen on screen, the agent does it. To take you to another conversation, it goes to the row, taps it, and drags the new page in. To show you a preview, it takes hold of the edge of the screen and pulls. When it needs your approval, it goes to that conversation and knocks. You can also poke it, or pick it up and throw it.

It already runs in our own agent app, and we are still working out how far the idea goes.

## Use cases

### It takes you there

A conversation has finished. OooOo swings over to it, pulls its page across, then grabs the edge of the screen and pulls the preview open. When you are done, it puts everything back.

<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/readme/case-guide-dark.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/case-guide-light.png">
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/case-guide-dark.gif">
  <img src="docs/readme/case-guide-light.gif" alt="In a chat app, OooOo swings to a conversation that has just finished, pulls its page across the screen, then grabs the right edge and pulls a preview open.">
</picture>

This is the engine running in a small mock interface, not an edited video. [`demo/ui.html`](demo/ui.html) is a larger one you can click around in: it is a single file, so just open it.

## Getting started

Put it on a canvas:

```js
const o = new Ooo({ actions: await (await fetch('./actions/index.json')).json() });
o.play('wave');
setInterval(() => { o.update(1 / 60); draw(ctx, 660, 500, o.frame()); }, 1000 / 60);
```

`Ooo` comes from `src/ooo.js` and `draw` from `src/draw.js`. They are plain ES modules with no dependencies and no build step. There is no npm package yet, so clone the repository or copy the files.

## How it looks

- Everything is a silhouette in one color. There are no outlines, gradients or shades.
- Where two shapes overlap, the color inverts. The eyes are two holes in the body.
- The body and the hands stay round. Effort shows in size, tilt and where the hands go.
- Props use as few solid shapes as possible. The hourglass is two rounded triangles and a stream of sand.

Because there is only one color, you can pass it your page's text color (`draw(…, { color })`) and it fits in light or dark mode.

## Motion files

A motion is a small JSON file. It says where the body, hands and eyes should be heading and how the movement should feel. Springs and gravity work out the rest while it plays, so there are no keyframes, and any motion can be interrupted at any point by another.

This is all of [`nod`](actions/nod.json) apart from its labels:

```json
{
  "ooo": 1,
  "name": "nod",
  "when": { "events": ["ok"] },
  "steps": [
    { "repeat": 2, "steps": [
      { "for": 0.17, "body": { "squash": 0.16 }, "eyes": "open", "look": [0, -0.8], "feel": "quick" },
      { "for": 0.19, "body": { "squash": -0.03 }, "look": [0, 0.25], "feel": "quick" }
    ] },
    { "for": 0.45, "eyes": "happy", "look": [0, 0] }
  ]
}
```

`when` lists the events a motion answers to, so your app can report what happened and let the character choose:

```js
o.event('done');                       // picks a motion that answers to "done"
o.play(['computer', 'aha', 'cheer']);  // one after another
o.signal('loud', 0.4);                 // a live value; motions read it as $loud
o.feed('{"play":"wave"}');             // one line of JSON at a time, for streaming
```

There are 33 motions in [`actions/`](actions). Some leave things behind: snow piles up on its head and stays there until it shakes it off. The full format is in [`docs/format.md`](docs/format.md).

## Adding a motion

1. Copy a motion close to what you want into `actions/<name>.json` and edit the steps.
2. Run `node tools/check.mjs <name>`. It checks the format, then plays the motion to see that it stays in frame, comes to an end, and can be cut into and out of other motions without a jump.
3. Run `node tools/build.mjs && node tools/strip.mjs out.png <name>` and look at the picture. If you can't tell what it is doing from the silhouette alone, change it. This step needs Chrome.

A coding agent can do the same. [`AGENTS.md`](AGENTS.md) has the steps and the drawing rules, so a request like this is enough:

> Read AGENTS.md and add a motion where OooOo blows out a candle.

## Letting it move your interface

[`ui/roam.js`](ui/roam.js) is the layer that walks around a page. You give it a full-screen canvas and a place to stand, and it gives you verbs:

```js
const roam = new Roam({ canvas, actions, home: () => [60, 80], ledges: () => [] });
roam.wake();

roam.run(async () => {
  await roam.go(() => { const r = row.getBoundingClientRect(); return [r.right - 40, r.top]; });
  await roam.reach(1, () => { const r = row.getBoundingClientRect(); return [r.right - 12, r.top + 8]; });
  row.click();
  await roam.go(roam.home);
});
```

Positions are functions, so it keeps up when the layout moves. Calling `run` again drops the current errand and starts the new one from wherever the character is. Draggable edges are `Curtain` objects; [`ui/template.html`](ui/template.html), the source of the demo page, shows how to wire them up.

This layer is newer than the rest and its API may change.

## License

Released under the [MIT License](LICENSE).
