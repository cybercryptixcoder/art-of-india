// Shared by every test and by tools/stills.mjs: open the built page in a real Chrome and look at what it shows.
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import sharp from 'sharp';

export { sharp };
export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const OUT = resolve(ROOT, 'tests/out');
mkdirSync(OUT, { recursive: true });
export const PAGE = pathToFileURL(resolve(ROOT, 'first/index.html')).href;

/** Set CHROME to a browser of your own, otherwise an installed Chrome is used, otherwise Playwright's. */
export function launch() {
  const executablePath = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
  return chromium.launch({ executablePath, args: ['--no-sandbox'] });
}

/** Wait until every wanted tile is painted and faded in. */
export async function settle(page, max = 25000) {
  const t0 = Date.now();
  for (;;) {
    await page.waitForTimeout(80);
    const [waiting, busy] = await page.evaluate(() => [__art.queue.length, __art.busy]);
    if ((!waiting && !busy) || Date.now() - t0 > max) break;
  }
  await page.waitForTimeout(420);
}

/** Share of the screenshot that is pure black. The artwork never uses pure black, so any at all means a failure. */
export async function black(page) {
  const { data } = await sharp(await page.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let n = 0;
  for (let i = 0; i < data.length; i += 3) if (!data[i] && !data[i + 1] && !data[i + 2]) n++;
  return n / (data.length / 3);
}

/** How much colours vary across the screenshot. A painted view is about 50 to 90; a blank one is near 0. */
export async function colours(page) {
  const { channels } = await sharp(await page.screenshot()).stats();
  return channels.reduce((sum, c) => sum + c.stdev, 0) / 3;
}

export const state = page =>
  page.evaluate(() => ({
    z: __art.Z(),
    x: __art.cam.x,
    y: __art.cam.y,
    depth: document.getElementById('depth').textContent,
    dive: document.getElementById('dive').textContent,
    tiles: __art.tiles.size,
    size: __art.size, // [canvas width, canvas height, tile sizes in px, tile limit, workers alive]
  }));

/** Tell the page that something changed, so it draws again after a test moved the camera directly. */
export const poke = page =>
  page.evaluate(() => document.getElementById('view').dispatchEvent(new WheelEvent('wheel', { cancelable: true })));

export const hideControls = page => page.addStyleTag({ content: '.dock{display:none!important}' });

/** Share of pixels that clearly differ between two pictures of the same place, after shrinking and softening both. */
export async function changed(a, b) {
  let bad = 0;
  for (let i = 0; i < a.length; i += 3)
    if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 150) bad++;
  return (bad / (a.length / 3)) * 100;
}
export const small = (img, w, h) => img.resize(w, h, { fit: 'fill' }).blur(1.5).removeAlpha().raw().toBuffer();
