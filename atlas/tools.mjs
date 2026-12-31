// Shared by the tests and the stills: a real browser, and sharp for looking at pictures.
import { existsSync } from 'node:fs';
import * as playwright from 'playwright';
export { default as sharp } from 'sharp';

/** BROWSER=webkit (the engine of Safari) or firefox for another one. CHROME=path for a Chrome of your own. */
export const BROWSER = process.env.BROWSER || 'chromium';
export function launch() {
  if (BROWSER !== 'chromium') return playwright[BROWSER].launch();
  const executablePath = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
  return playwright.chromium.launch({ executablePath, args: ['--no-sandbox'] });
}
