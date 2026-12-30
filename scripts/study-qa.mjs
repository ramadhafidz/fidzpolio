// Run after npm run build. Serve files from out/ directly to Playwright.
import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadProjects } from '../src/data/content.ts';

const studies = loadProjects();

const origin = 'http://localhost:3000';
const root = resolve('out');
const output = '.shots/projects';
mkdirSync(output, { recursive: true });

async function check(browser, width, height, javaScriptEnabled = true) {
  const page = await browser.newPage({
    viewport: { width, height }, hasTouch: width <= 760, javaScriptEnabled,
    reducedMotion: width === 1024 ? 'reduce' : 'no-preference',
  });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const path = resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (url.origin !== origin || !path.startsWith(root + '/') || !existsSync(path)) return route.abort();
    return route.fulfill({ path });
  });

  for (const { slug, media, demoUrl, repo } of studies) {
    console.log('Checking', width, slug);
    await page.goto(origin + '/work/' + slug + '/');
    if (javaScriptEnabled) await page.evaluate(() => document.fonts.ready);
    const figure = page.locator('.case figure');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, slug);
    assert.equal(await figure.locator('figcaption').getByText(/placeholder/i).count(), Number(!!media.placeholder));
    assert.deepEqual(await page.locator('.case-actions a').evaluateAll(links => links.map(link => link.getAttribute('href'))),
      [demoUrl, repo].filter(Boolean));
    const shot = suffix => page.screenshot({ path: output + '/' + width + '-' + slug + suffix + '.png', animations: 'disabled' });
    if (javaScriptEnabled) await shot('');
    if (media.video) {
      const video = figure.locator('video');
      assert(await video.evaluate(v => v.paused && v.controls && !v.autoplay));
      assert.equal(await video.getAttribute('poster'), media.image);
      if (javaScriptEnabled) {
        await video.evaluate(v => v.play());
        await page.waitForFunction(() => document.querySelector('video').currentTime > 0.1);
        await video.evaluate(v => v.pause());
      }
      continue;
    }
    const link = figure.getByRole('link', { name: /Enlarge image/ });
    assert.equal(await link.getAttribute('href'), media.image);
    assert(await link.locator('img').evaluate(img => img.naturalWidth > 0));
    if (!javaScriptEnabled) continue;
    if (width <= 760) await link.tap();
    else await link.press('Enter');
    const modal = page.getByRole('dialog', { name: media.caption });
    await modal.waitFor();
    await modal.locator('img').evaluate(img => img.decode());
    await shot('-zoom');
    await modal.getByRole('button', { name: /Zoom/ }).click();
    await page.waitForFunction(() => {
      const pan = document.querySelector('.project-pan');
      return pan.scrollWidth > pan.clientWidth;
    });
    await modal.getByRole('button', { name: 'Fit' }).click();
    if (width <= 760) await modal.getByRole('button', { name: /Close/ }).tap();
    else await page.keyboard.press('Escape');
    await modal.waitFor({ state: 'hidden' });
    if (width > 760) assert(await link.evaluate(el => el === document.activeElement));
  }
  assert.deepEqual(errors, []);
  console.log('Passed', width, javaScriptEnabled ? 'interactive' : 'no JS');
  await page.close();
}

const engine = { chromium, firefox, webkit }[process.argv[2] || 'chromium'];
const browser = await engine.launch();
try {
  for (const [width, height] of [[1440, 900], [390, 844], [320, 568], [768, 1024], [1024, 680]]) {
    if (!process.argv[3] || process.argv.slice(3).includes(String(width))) await check(browser, width, height);
  }
  await check(browser, 390, 844, false);
} finally {
  await browser.close();
}
