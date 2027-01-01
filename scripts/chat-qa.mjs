// Run from the repo root on Node 24 after a QA build (see backend/README.md).
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp } from '../backend/app.ts';
import { openStore } from '../backend/store.ts';

const output = '.shots/chat';
mkdirSync(output, { recursive: true });
const site = 'http://localhost:3000';
const api = 'http://localhost:8787';
async function staticFile(route, root) {
  const url = new URL(route.request().url());
  if (url.origin !== site) return route.abort();
  const path = resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
  if (!path.startsWith(resolve(root) + '/') || !existsSync(path)) return route.abort();
  return route.fulfill({ path });
}

async function waitForHome(page) {
  // Hydration enables the hero button. The intro clears data-wake when its
  // transforms finish or are skipped, including on reduced-motion visits.
  await page.locator('html:not([data-wake]) .hero__idea:enabled').waitFor({ state: 'attached', timeout: 10000 });
}

async function layout(page) {
  await page.evaluate(() => document.fonts.ready);
  return page.locator('.brand, .hero__title, .hero__aside, .chapter, .site-footer').evaluateAll(nodes =>
    nodes.map(node => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return [node.className, x, y, width, height];
    }));
}

async function check(browser, width, height, motion = 'no-preference') {
  const phone = width <= 760 || (width <= 960 && height <= 500);
  const options = { viewport: { width, height }, reducedMotion: motion, hasTouch: phone, isMobile: phone };
  const page = await browser.newPage(options);
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let time = Date.now();
  const store = openStore(':memory:', 300, () => time);
  let down = false;
  const gate = Promise.withResolvers();
  let calls = 0;
  const app = createApp(store, async ({ question }) => {
    await gate.promise;
    return question.includes('available')
      ? { language: 'en', outcome: 'unknown', facts: [] }
      : { language: 'en', outcome: 'answered', facts: [question === 'Contact' ? 'profile.contact' : 'project.approveit'] };
  }, async token => token === 'qa', true);

  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === api) {
      calls++;
      if (down) return route.abort();
      time += 4000;
      const response = await app.request(url.pathname, {
        method: req.method(), headers: req.headers(), body: req.postData() ?? undefined,
      });
      return route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
    }
    if (url.hostname === 'challenges.cloudflare.com') {
      calls++;
      return route.fulfill({ contentType: 'text/javascript', body: `
        window.turnstile = { render(el, options) { options.callback("qa"); return "widget" }, remove() {} };
      ` });
    }
    return staticFile(route, 'out');
  });

  await page.goto(site);
  await waitForHome(page);
  assert.equal(calls, 0);
  const initial = await layout(page);
  if (existsSync(output + '/baseline/index.html')) {
    const before = await browser.newPage(options);
    await before.route('**/*', route => staticFile(route, output + '/baseline'));
    await before.goto(site);
    await waitForHome(before);
    assert.deepEqual(initial, await layout(before));
    await before.close();
  }

  const launcher = page.getByRole('button', { name: 'Ask Piko about Hafidz' });
  const panel = page.getByRole('dialog');
  const input = panel.getByRole('textbox');
  const mood = name => panel.locator(`[data-mood="${name}"]`).waitFor();
  async function shot(name) {
    await page.waitForTimeout(250);
    if (name === 'open' || name === 'sleepy') {
      await panel.evaluate(el => Promise.all(el.getAnimations({ subtree: true })
        .filter(animation => animation instanceof CSSTransition).map(animation => animation.finished)));
      await panel.locator('[data-actor]:not([data-flying]) [data-tip][rx="0"]').waitFor();
      const actor = await panel.locator('[data-actor]').boundingBox();
      const dock = await panel.locator('[data-dock]').boundingBox();
      assert.ok(Math.abs(actor.x - dock.x) < 1 && Math.abs(actor.y - dock.y) < 1);
      assert.equal(await launcher.evaluate(el => getComputedStyle(el).opacity), '0');
    }
    const box = await (name === 'closed' ? launcher : panel).boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= width && box.y + box.height <= height);
    if (name === 'closed') {
      assert.ok(box.width >= 44 && box.height >= 44);
      if (phone) {
        const brand = await page.locator('.brand').boundingBox();
        const icon = await launcher.locator('[data-icon]').boundingBox();
        assert.ok(Math.abs(box.x - brand.x - brand.width) < 1);
        assert.ok(Math.abs(icon.x - box.x) < 1 && icon.width > 16);
        assert.ok(icon.x + icon.width / 2 < width / 2);
      } else assert.ok(box.width <= (await page.locator('.brand').boundingBox()).width);
      assert.equal((await launcher.innerText()).trim(), phone ? '' : 'ASK PIKO');
    } else {
      if (phone) assert.deepEqual(box, { x: 0, y: 0, width, height });
      else assert.ok(box.width < width && box.height < height);
    }
    const small = await page.locator('dialog[open] :is(button, a, textarea)').evaluateAll(nodes =>
      nodes.filter(node => node.offsetHeight < 44 || node.offsetWidth < 44).map(n => n.outerHTML));
    assert.deepEqual(small, []);
    if (name !== 'closed') assert.equal(await panel.evaluate(node => node.scrollWidth > node.clientWidth), false);
    if (width === 1440 || width === 390) await page.screenshot({ path: `${output}/${width}-${name}.png` });
  }
  await shot('closed');
  const bubbleFill = () => launcher.locator('svg:first-child > path').first().evaluate(el => getComputedStyle(el).fill);
  const restingFill = await bubbleFill();
  await launcher.locator('[data-tip][rx="9"]').waitFor();
  if (!phone && motion !== 'reduce') {
    await launcher.hover();
    await launcher.locator('[data-tip][rx="0"]').waitFor();
    await page.mouse.move(width / 2, height / 2);
    await launcher.locator('[data-tip][rx="9"]').waitFor();
  }
  await launcher.focus();
  await page.keyboard.press('Enter');
  await panel.getByText('15 questions left today').waitFor();
  assert.ok(await panel.evaluate(el => el.contains(document.activeElement)));
  await panel.getByRole('heading', { name: /Ask Piko/i }).waitFor();
  await panel.getByText('Hi, I’m Piko').waitFor({ state: 'attached' });
  await shot('open');
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  const violations = await page.evaluate(async () => (await window.axe.run('dialog')).violations.map(v => [v.id, v.nodes.map(n => n.target)]));
  assert.deepEqual(violations, []);
  if (motion === 'reduce') assert.equal(await panel.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
  if (phone) {
    // Simulate keyboards that pan and shrink only the visual viewport.
    await input.tap();
    await page.evaluate(() => {
      Object.defineProperties(visualViewport, {
        height: { configurable: true, value: 300 },
        offsetTop: { configurable: true, value: 36 },
      });
      visualViewport.dispatchEvent(new Event('resize'));
    });
    assert.deepEqual(await panel.boundingBox(), { x: 0, y: 36, width, height: 300 });
    const composer = await input.boundingBox();
    const messages = await panel.getByRole('log').boundingBox();
    assert.ok(messages.height > 0 && messages.y + messages.height <= composer.y);
    assert.ok(composer.y + composer.height <= 336);
    await page.evaluate(() => {
      delete visualViewport.height;
      delete visualViewport.offsetTop;
      visualViewport.dispatchEvent(new Event('resize'));
    });
    assert.deepEqual(await panel.boundingBox(), { x: 0, y: 0, width, height });
  }
  if (width === 390 || width === 1440) {
    await input.fill('Halo AI');
    await input.press('Enter');
    await panel.getByText(/Halo! Aku Piko/).waitFor();
    await panel.getByText('15 questions left today').waitFor();
    await mood('wave');
  }
  await input.fill('a'.repeat(501));
  await mood('listening');
  assert.ok(await panel.getByRole('button', { name: 'Send question' }).isDisabled());
  await input.fill('Has Hafidz built a document approval app?');
  await input.press('Enter');
  await mood('thinking');
  await panel.locator('[data-tip][rx="9"]').waitFor();
  await shot('thinking');
  gate.resolve();
  await mood('talking');
  await mood('proud');
  await panel.locator('[data-eyes] rect[data-lid][rx="0"]').waitFor();
  assert.equal(await panel.getByText('View ApproveIt', { exact: false }).getAttribute('href'), '/work/approveit/');
  assert.equal(await panel.getByText('View ApproveIt', { exact: false }).getAttribute('target'), null);
  await shot('project');
  await input.fill('Is Hafidz available in December?');
  await input.press('Enter');
  await mood('confused');
  await panel.locator('[data-lid]:not([rx="0"]):not([rx="5"])').waitFor();
  await panel.getByText('13 questions left today').waitFor();
  const emailLink = panel.getByRole('link', { name: /Email/ });
  assert.equal(await emailLink.count(), 1);
  assert.equal(await emailLink.getAttribute('target'), '_blank');
  assert.equal(await emailLink.getAttribute('rel'), 'noopener noreferrer');
  await shot('unknown');
  await page.keyboard.press('Escape');
  await launcher.waitFor();
  assert.ok(await launcher.evaluate(el => document.activeElement === el));
  assert.deepEqual(await layout(page), initial);
  // Interrupt the exit, then dismiss again before the entrance finishes.
  await page.keyboard.press('Enter');
  await panel.getByText('13 questions left today').waitFor();
  await input.fill('Keep this draft');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Enter');
  await panel.getByText('13 questions left today').waitFor();
  assert.equal(await input.inputValue(), 'Keep this draft');
  await page.keyboard.press('Escape');
  await page.locator('dialog').waitFor({ state: 'hidden' });
  await launcher.locator('[data-icon] [data-tip][rx="9"]').waitFor();
  assert.ok(await launcher.evaluate(el => document.activeElement === el));
  if (phone) {
    const menu = page.locator('.chapter-menu');
    const toggle = menu.locator('summary');
    await toggle.tap();
    await menu.getByRole('button', { name: 'Ask Piko' }).tap();
    await panel.getByText('13 questions left today').waitFor();
    assert.equal(await menu.evaluate(el => el.open), false);
    assert.equal(await input.inputValue(), 'Keep this draft');
    await page.keyboard.press('Escape');
    await page.locator('dialog').waitFor({ state: 'hidden' });
    assert.ok(await toggle.evaluate(el => document.activeElement === el));
  }
  down = true;
  await page.reload();
  await waitForHome(page);
  await launcher.click();
  await mood('sleepy');
  const linkedinLink = panel.getByRole('link', { name: /LinkedIn/ });
  await linkedinLink.waitFor();
  assert.equal(await linkedinLink.getAttribute('target'), '_blank');
  assert.equal(await linkedinLink.getAttribute('rel'), 'noopener noreferrer');
  await shot('sleepy');
  await panel.getByRole('button', { name: 'Close chat' }).click();
  // The desktop close button sits over the launcher. Leave the pointer there.
  if (!phone && motion !== 'reduce') {
    assert.equal(await bubbleFill(), restingFill, 'Keep the lime backdrop while the dark mascot returns');
    await launcher.locator('[data-icon] [data-tip][rx="0"]').waitFor();
    assert.ok(await launcher.evaluate(el => el.matches(':hover')));
    assert.notEqual(await bubbleFill(), restingFill, 'Restore hover without a pointer movement');
  }
  await launcher.locator('[data-icon] [data-head]').waitFor();
  down = false;
  await launcher.click();
  await panel.getByText('13 questions left today').waitFor();
  await input.fill('Contact');
  await input.press('Enter');
  await mood('wave');
  await panel.getByRole('link', { name: /Contact/ }).click();
  await page.waitForURL(site + '/#contact');
  assert.ok(await launcher.isVisible());
  assert.deepEqual(errors, []);
  console.log('Passed', width, height, motion);
  store.close();
  await page.close();
}

const sizes = [[390, 844], [844, 390], [1440, 900], [320, 568, 'reduce'], [768, 1024, 'reduce'], [1024, 679], [1024, 680]];
for (const size of sizes) {
  if (process.argv.length > 2 && !process.argv.slice(2).includes(String(size[0]))) continue;
  const browser = await chromium.launch();
  try {
    await check(browser, ...size);
  } finally {
    await browser.close();
  }
}
