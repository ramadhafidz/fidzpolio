// Run after npm run build. Serve files from out/ directly to Playwright.
import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadPortfolio } from '../src/data/content.ts';

const { studies, timeline } = loadPortfolio();

const origin = 'http://localhost:3000';
const root = resolve('out');
const output = '.shots/projects';
mkdirSync(output, { recursive: true });

async function checkArchive(page, javaScriptEnabled) {
  await page.goto(origin + '/work/?view=list');
  const layout = javaScriptEnabled ? 'list' : 'grid';
  await page.locator('.archive-results[data-layout=' + layout + ']').waitFor();
  const links = page.locator('.archive-project');
  assert.deepEqual(await links.evaluateAll(items => items.map(link => link.pathname)),
    studies.map(({ slug }) => '/work/' + slug + '/'));
  assert.equal(await page.locator('.archive-tools').isVisible(), javaScriptEnabled);
  if (!javaScriptEnabled) return;

  const filter = page.getByLabel('Filter by category');
  const years = [...new Set(studies.flatMap(p => p.year ? [String(p.year)] : []))].sort().reverse();
  assert.deepEqual(await page.getByLabel('Filter by year').locator('option:not([value=""])').allTextContents(), years);
  const last = studies.at(-1);
  await links.last().click();
  await page.locator('.case').waitFor();
  await page.goBack();
  await page.locator('[data-layout=list]').waitFor();
  await page.waitForFunction(slug => {
    const rect = document.getElementById('project-' + slug)?.getBoundingClientRect();
    return rect && rect.top >= 0 && rect.top < innerHeight;
  }, last.slug);

  const project = studies.find(p => p.media.video) ?? last;
  await filter.selectOption(project.category);
  await page.waitForURL(url => url.searchParams.get('category') === project.category);
  const item = page.locator('#project-' + project.slug);
  if (project.media.video) {
    await item.locator('button').click();
    await page.waitForFunction(() => document.querySelector('.archive video')?.currentTime > 0);
    await item.locator('button').click();
    await item.locator('video').waitFor({ state: 'detached' });
  }
  await item.locator('a').press('Enter');
  await page.getByRole('link', { name: /Back to archive/ }).click();
  await page.locator('[data-layout=list]').waitFor();
  assert.equal(await filter.inputValue(), project.category);
  assert.equal(await links.count(), studies.filter(p => p.category === project.category).length);
  await page.getByRole('button', { name: /Clear filters/ }).click();
  await page.getByRole('button', { name: 'Grid' }).click();
  await page.locator('[data-layout=grid]').waitFor();
  assert.equal(await links.count(), studies.length);
}

async function checkTimeline(page, javaScriptEnabled) {
  await page.goto(origin + '/experience/');
  const rows = page.locator('.timeline-list li');
  assert.deepEqual(await rows.evaluateAll(items => items.map(item => item.id)),
    timeline.map(({ slug }) => 'entry-' + slug));
  assert.deepEqual(await rows.locator('time').allTextContents(),
    timeline.flatMap(({ year }) => year ? [String(year)] : []));
  assert.equal(await page.locator('.timeline-actions a[download]').count(), 1);
  assert(await rows.locator('.timeline-copy').evaluateAll(items =>
    items.every(item => item.clientWidth > 180 && item.scrollWidth <= item.clientWidth + 1)));
  const entry = timeline.findLast(({ link }) => link && 'project' in link);
  if (!entry || !javaScriptEnabled) return;

  const id = 'entry-' + entry.slug;
  await page.locator('#' + id + ' a').click();
  await page.getByRole('link', { name: /Back to timeline/ }).click();
  await page.waitForURL(url => url.pathname === '/experience/' && url.hash === '#' + id);
  await page.waitForFunction(id => {
    const rect = document.getElementById(id)?.querySelector('h2').getBoundingClientRect();
    return rect && rect.top >= 60 && rect.top < innerHeight;
  }, id);
}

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

  await checkArchive(page, javaScriptEnabled);
  await checkTimeline(page, javaScriptEnabled);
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
