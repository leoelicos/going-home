// Smoke test: play the whole game through with a real browser, once with a mouse and
// once with only the keyboard (reduced motion, 320px wide).
//   npm run build && npm test
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, ms, what) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await fn()) return;
    await sleep(100);
  }
  throw new Error(`Timed out: ${what}`);
}

const port = await freePort();
const preview = spawn(join(root, "node_modules", ".bin", "vite"), ["preview", "--host", "127.0.0.1", "--port", String(port)], {
  cwd: root,
  stdio: ["ignore", "pipe", "pipe"],
  detached: true,
});
let ready = false;
const onData = (b) => {
  if (/127\.0\.0\.1|localhost|Local:/.test(b.toString())) ready = true;
};
preview.stdout.on("data", onData);
preview.stderr.on("data", onData);

const url = `http://127.0.0.1:${port}/`;
let browser;
let failed = false;

async function newPage(opts) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(url);
  return { page, errors };
}

const phaseOf = (page) => () => page.locator("main").getAttribute("data-phase");
const is = (page, p) => async () => (await phaseOf(page)()) === p;

try {
  await waitFor(() => ready, 20000, "vite preview did not start");
  await waitFor(() => fetch(url).then((r) => r.ok, () => false), 20000, "vite preview is not answering");
  browser = await chromium.launch({ channel: "chrome", args: ["--no-sandbox"] });

  /* ---- 1. mouse / touch-style play-through ---- */
  {
    const { page, errors } = await newPage({ viewport: { width: 390, height: 700 } });
    await waitFor(is(page, "title"), 5000, "title screen");
    const play = page.getByRole("button", { name: "Play", exact: true });
    await play.waitFor();
    await play.click({ force: true }); // the button gently pulses, so skip the "stable" check

    await waitFor(is(page, "walk"), 5000, "walk phase");
    await page.mouse.move(195, 300);
    await page.mouse.down();
    await waitFor(is(page, "roll"), 30000, "man reaches the snowman spot");
    await page.mouse.up();

    for (let i = 0; i < 60 && !(await is(page, "decorate")()); i++) {
      await page.mouse.click(195, 300);
      await sleep(i % 5 === 4 ? 1100 : 220);
    }
    await waitFor(is(page, "decorate"), 5000, "three snowballs stacked");

    for (const name of ["Add eyes and a smile", "Add a carrot nose", "Add a top hat", "Add a scarf"]) {
      await page.getByRole("button", { name }).click({ force: true });
      await sleep(250);
    }
    await waitFor(is(page, "done"), 20000, "Santa arrives and the game is done");
    const again = page.getByRole("button", { name: "Play again" });
    await again.waitFor();
    await again.click({ force: true });
    await waitFor(is(page, "walk"), 5000, "play again restarts");
    if (errors.length) throw new Error("Console errors: " + errors.join(" | "));
    console.log("ok  mouse play-through");
    await page.context().close();
  }

  /* ---- 2. keyboard only, reduced motion, 320px ---- */
  {
    const { page, errors } = await newPage({ viewport: { width: 320, height: 568 }, reducedMotion: "reduce" });
    await waitFor(is(page, "title"), 5000, "title screen");
    await page.keyboard.press("Enter"); // Play button is focused on load
    await waitFor(is(page, "walk"), 5000, "walk phase via keyboard");
    await page.keyboard.down("ArrowRight");
    await waitFor(is(page, "roll"), 30000, "walk with the arrow key");
    await page.keyboard.up("ArrowRight");
    for (let i = 0; i < 60 && !(await is(page, "decorate")()); i++) {
      await page.keyboard.press("Space");
      await sleep(i % 5 === 4 ? 1100 : 220);
    }
    await waitFor(is(page, "decorate"), 5000, "snowballs via keyboard");
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Space");
      await sleep(250);
    }
    await waitFor(is(page, "done"), 20000, "done via keyboard");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (overflow) throw new Error("Page scrolls sideways at 320px");
    if (errors.length) throw new Error("Console errors: " + errors.join(" | "));
    console.log("ok  keyboard + reduced motion at 320px");
    await page.context().close();
  }
} catch (err) {
  failed = true;
  console.error("FAIL", err);
} finally {
  await browser?.close();
  try {
    process.kill(-preview.pid);
  } catch {
    /* already gone */
  }
}
process.exit(failed ? 1 : 0);
