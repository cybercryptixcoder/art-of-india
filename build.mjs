// Builds the site, Endless, into dist/.   Run: node build.mjs   (needs nothing but Node)
// The site itself is in atlas/. This is only here so that the usual settings, "node build.mjs" and "dist", give the right thing.
import { cpSync, rmSync } from 'node:fs';
import { build } from './atlas/build.mjs';

const dist = new URL('dist/', import.meta.url);
rmSync(dist, { recursive: true, force: true });
cpSync(await build(), dist, { recursive: true });
console.log('dist/ is ready: Endless, nineteen art forms');
