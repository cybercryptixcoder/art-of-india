// Pictures taken from the finished site:     node landing/own.mjs
//   the three examples on the front page, made with /make -> landing/own/*.webp
//   the picture for link previews and the one in the README -> public/share.jpg, images/screenshot.jpg
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { serve } from '../serve.mjs';
import { launch, sharp } from '../tools.mjs';
import { OWN } from './examples.mjs';

mkdirSync(new URL('own/', import.meta.url), { recursive: true });
const host = await serve(fileURLToPath(await build())),
  browser = await launch(),
  page = await browser.newPage({ viewport: { width: 1500, height: 1500 } });
for (const [name, { hash }] of Object.entries(OWN)) {
  await page.goto('about:blank');
  await page.goto(host.url + 'make#' + hash);
  await page.waitForFunction(() => window.studio?.done, {}, { timeout: 60000 });
  const url = await page.evaluate(() => document.getElementById('view').toDataURL());
  const { data, info } = await sharp(Buffer.from(url.split(',')[1], 'base64'))
    .resize({ width: 640 })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });
  writeFileSync(new URL(`own/${name}.webp`, import.meta.url), data);
  console.log(name, info.width, info.height, (data.length / 1e3).toFixed(0) + ' KB');
}
// the picture for link previews, and the one in the README: the front page itself
for (const [file, width, height] of [
  ['../public/share.jpg', 1200, 630],
  ['../images/screenshot.jpg', 1440, 810],
]) {
  await page.setViewportSize({ width, height });
  await page.goto(host.url);
  await page.waitForTimeout(3600);
  if (file.includes('share')) await page.addStyleTag({ content: 'nav, .go { visibility: hidden }' });
  writeFileSync(
    new URL(file, import.meta.url),
    await sharp(await page.screenshot())
      .jpeg({ quality: 90, chromaSubsampling: '4:4:4' })
      .toBuffer(),
  );
}
await browser.close();
host.close();
process.exit(0);
