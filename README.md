# Going Home

A sparkly, no-reading-needed web game for little kids (made for a 4-year-old).

A man is walking home through a sunny, snowy day. When he gets to his house he builds a **snowman**, and as soon as the snowman is finished… **Santa Claus** swoops in! Ho ho ho!

**Play it:** https://going-home-lake.vercel.app

## How to play

1. Press the big pink **Play** button.
2. **Press and hold** anywhere (or tap again and again) to help the man walk home. Every tap makes sparkles and a happy chime. Tap the sun, or the trees, for surprises.
3. At his house the man rolls three snowballs. **Tap** to make each one grow, then it jumps up onto the snowman.
4. Tap the big pictures at the bottom (eyes, carrot nose, top hat, scarf) to dress the snowman. Tapping the snow also adds the next one.
5. When the snowman is finished there is a big burst of sparkles and confetti, a rainbow appears, and Santa's sleigh swoops in. Santa hops out and says **Ho ho ho!**
6. Press the big green **Again!** button to play again.

There is no way to lose and nothing to read.

### Controls

| Input | What it does |
| --- | --- |
| Touch / mouse | Press and hold to walk, tap to sparkle, roll, and decorate |
| Keyboard | **Space** / **Enter** / **Arrow keys** work like a tap or a hold; **Tab** reaches the buttons |
| Sound button (top right) | Turn the synthesized chimes on or off (remembered on this device) |

Accessibility notes: all sounds are generated in the browser and can be muted; `prefers-reduced-motion` calms the sun, snowfall, confetti and sleigh flight (Santa just pops in); the canvas has a text description and progress is announced to screen readers through a live region; buttons are at least 64px.

## Tech

- [React](https://react.dev) 19 for the shell (start screen, sound button, decorating tray, Play again button)
- [Vite](https://vite.dev) + TypeScript
- The whole game scene is drawn on a single `<canvas>` with 2D shapes: no image or audio files, no backend, no network requests
- Layout is mobile-first from 320px wide, portrait and landscape: the scene scales to fit and the sky simply grows taller or wider

```
src/
  App.tsx            React shell and DOM buttons
  icons.tsx          Inline SVG icons
  style.css
  game/
    engine.ts        Game loop, input, phases, camera, rendering
    draw.ts          Drawing helpers: man, snowman, Santa, sleigh, house, scenery
    particles.ts     Sparkles, snow puffs, confetti
    audio.ts         Web Audio chimes ("ho ho ho", jingle bells, pops)
    constants.ts     World layout and game constants
tests/smoke.mjs      Playwright smoke test
```

## Run it

You need [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173).

### Build

```bash
npm run build     # type-check + production build into dist/
npm run preview   # serve dist/ locally
```

### Test

The smoke test plays the whole game, once with a mouse and once with only the keyboard in reduced-motion mode at 320px wide. It needs Google Chrome and a production build:

```bash
npm run build
npm test
```

## Deploy

It is a static Vite app, so Vercel needs no configuration: framework preset **Vite**, build command `npm run build`, output directory `dist`.
