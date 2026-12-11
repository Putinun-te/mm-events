// Renders the HTML diagrams in deploy/diagrams/html to PNG at 2x.
// Uses the Playwright install from the frontend, so run `npm ci` in
// main_frontend/concert1 (and `npx playwright install chromium`) first:
//   node deploy/diagrams/render-html.mjs
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, '../../main_frontend/concert1/package.json'));
const { chromium } = require('@playwright/test');

// [source html, output png]
const PAGES = [
  ['html/overview.html', 'overview.png'],
  ['html/aws.html', 'aws.png'],
  ['html/gcp.html', 'gcp.png'],
  ['html/azure.html', 'azure.png'],
];

const browser = await chromium.launch();
try {
  for (const [src, out] of PAGES) {
    const page = await browser.newPage({ deviceScaleFactor: 2 });
    await page.goto(pathToFileURL(join(here, src)).href, { waitUntil: 'load' });
    const canvas = page.locator('#canvas');
    const { width, height } = await canvas.boundingBox();
    await page.setViewportSize({ width: Math.ceil(width), height: Math.ceil(height) });
    await canvas.screenshot({ path: join(here, out) });
    console.log(`${src} -> ${out}`);
    await page.close();
  }
} finally {
  await browser.close();
}
