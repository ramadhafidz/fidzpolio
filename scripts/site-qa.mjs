// Run after npm run build. Serves files from out/ directly to Playwright.
import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadPortfolio } from '../src/data/content.ts';
import { cv, email } from '../src/data/portfolio.ts';
import { availability } from '../src/data/site.ts';

const { selected, studies, lineup } = loadPortfolio();
const origin = 'http://localhost:3000';
const root = resolve('out');

function checkExport() {
  const headersPath = resolve(root, '_headers');
  assert(existsSync(headersPath), 'Missing out/_headers');
  const headers = readFileSync(headersPath, 'utf8');
  for (const required of [
    'X-Content-Type-Options: nosniff',
    'Referrer-Policy: strict-origin-when-cross-origin',
    "Content-Security-Policy: frame-ancestors 'none'",
  ]) {
    assert(headers.includes(required), `Missing header in out/_headers: ${required}`);
  }

  assert.deepEqual(readdirSync(resolve(root, 'portraits')), ['hafidz.webp']);
  for (const file of [
    'robots.txt', '404.html', 'Hafidz-Ramadhan-CV.pdf', 'og.png',
    'cursors/arrow.svg', 'cursors/hand.svg', 'cursors/open.svg', 'cursors/spark.svg', 'cursors/zoom.svg',
  ]) {
    assert(existsSync(resolve(root, file)), `Missing exported asset: out/${file}`);
  }
  assert(!existsSync(resolve(root, 'crt-profile.gif')), 'Retired crt-profile.gif must not be exported');

  const expectedMedia = new Set(studies.flatMap(({ media }) =>
    [media.image, media.video, media.captions].filter(Boolean).map(p => p.slice(1))));
  const projectsDir = resolve(root, 'projects');
  if (existsSync(projectsDir)) {
    for (const entry of readdirSync(projectsDir, { withFileTypes: true })) {
      assert(entry.isFile(), `Unexpected non-file in out/projects/${entry.name}`);
      assert(expectedMedia.has('projects/' + entry.name), `Unreferenced exported media: out/projects/${entry.name}`);
    }
  }

  const home = readFileSync(resolve(root, 'index.html'), 'utf8').split('</head>')[0];
  assert(home.includes('<title>Hafidz Ramadhan · fidzpolio</title>'));
  for (const tag of ['property="og:title"', 'name="twitter:title"']) {
    assert(home.includes(tag + ' content="Hafidz Ramadhan · Software Developer"'));
  }
  const icon = home.match(/<link rel="icon"[^>]*href="([^"]+)"/)?.[1];
  assert(icon && existsSync(resolve(root, '.' + icon)), 'Static favicon missing from export');
  assert.match(readFileSync(resolve(root, '.' + icon), 'utf8'), /prefers-color-scheme: dark/);

  const sitemap = readFileSync(resolve(root, 'sitemap.xml'), 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert(locs.length >= studies.length + 4, 'Sitemap missing expected routes');
  for (const loc of locs) {
    const { pathname } = new URL(loc);
    const target = resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : '/index.html'));
    assert(existsSync(target), `Sitemap URL missing in out/: ${pathname}`);
  }
  console.log('Passed export & security header checks');
}

async function openPage(browser, { width, height, reducedMotion = 'no-preference', javaScriptEnabled = true, initScript } = {}) {
  const hasTouch = width <= 760 || (width <= 960 && height <= 500);
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch,
    reducedMotion,
    javaScriptEnabled,
  });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
  page.on('console', msg => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    const loc = msg.location().url || '';
    if (loc && !loc.startsWith(origin)) return;
    if (text.includes('404 (Not Found)') && loc.includes('/missing-route/')) return;
    errors.push(`console.error: ${text} (${loc})`);
  });
  if (initScript) await page.addInitScript(initScript);
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/missing-route/') {
      return route.fulfill({ status: 404, contentType: 'text/html; charset=utf-8', path: resolve(root, '404.html') });
    }
    const path = resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (!path.startsWith(root + '/') || !existsSync(path)) return route.abort();
    return route.fulfill({ path });
  });
  return { page, errors };
}

async function waitSettled(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

async function assertNoOverflow(page, width, label) {
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  assert(scrollWidth <= width + 1, `Horizontal overflow on ${label} at ${width}px: ${scrollWidth} > ${width}`);
}

async function assertNoNestedInteractive(page, label) {
  const nested = await page.locator('.site-main :is(a button, button a, a a, button button)').count();
  assert.equal(nested, 0, `Nested interactive elements found on ${label}`);
}

async function assertPureWebPreviews(page, selector, label) {
  const media = await page.locator(`${selector} :is(img, video)`).count();
  assert.equal(media, 0, `Unexpected img/video inside ${label}`);
}

async function assertNoAxeViolations(page, label) {
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] },
    });
    return result.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`);
  });
  assert.deepEqual(violations, [], `axe violations on ${label}`);
}

async function checkChapterThresholds(browser) {
  for (const [width, height, reducedMotion, expectedHorizontal] of [
    [1440, 900, 'no-preference', true],
    [1024, 680, 'no-preference', true],
    [1024, 679, 'no-preference', false],
    [1024, 680, 'reduce', false],
    [768, 1024, 'no-preference', false],
    [390, 844, 'no-preference', false],
    [320, 568, 'no-preference', false],
  ]) {
    const { page, errors } = await openPage(browser, { width, height, reducedMotion });
    try {
      await page.goto(origin + '/');
      // The static export always starts stacked. Check the layout after hydration.
      await page.locator('.hero__idea:enabled').waitFor({ state: 'attached' });
      await waitSettled(page);
      const isHorizontal = await page.locator('.chapters.is-horizontal').count() === 1;
      assert.equal(isHorizontal, expectedHorizontal, `Expected is-horizontal=${expectedHorizontal} at ${width}x${height} (${reducedMotion})`);
      await assertNoOverflow(page, width, '/');
      const portrait = await page.locator('.portrait').boundingBox();
      const bio = await page.locator('.bio').boundingBox();
      assert(width <= 760 ? portrait.y + portrait.height <= bio.y : portrait.x + portrait.width <= bio.x,
        `About portrait overlaps the introduction at ${width}px`);
      if (reducedMotion === 'reduce') {
        assert.equal(await page.locator('.scroll-progress').evaluate(el => getComputedStyle(el).display), 'none');
      }
      if (!expectedHorizontal) {
        const menu = page.locator('.chapter-menu');
        const summary = menu.locator('summary');
        await summary.click();
        assert(await menu.evaluate(el => el.open), `Menu did not open at ${width}x${height}`);
        await menu.getByRole('link').first().waitFor();
        assert.equal(await menu.getByRole('link').count(), 6);
        assert(await menu.locator('nav').evaluate(el => el.scrollWidth <= el.clientWidth), 'Menu clips its labels');
        await page.keyboard.press('Escape');
        assert(!(await menu.evaluate(el => el.open)), 'Menu did not close on Escape');
        assert(await summary.evaluate(el => document.activeElement === el), 'Escape did not return focus to Menu');
        await summary.click();
        if (width <= 760) {
          assert.deepEqual(await menu.locator('nav').boundingBox(), { x: 0, y: 0, width, height });
          const rows = await menu.getByRole('link').evaluateAll(links => links.map(link => link.offsetTop));
          assert.deepEqual(rows, rows.toSorted((a, b) => a - b), 'Section order changed');
          await summary.tap();
          assert(!(await menu.evaluate(el => el.open)), 'Close icon did not close the menu');
        } else {
          const cta = await page.locator('.hero__cta a[href="#work"]').boundingBox();
          await page.mouse.click(cta.x + 12, cta.y + 12);
          assert(!(await menu.evaluate(el => el.open)), 'Menu did not close on outside click');
          assert.equal(new URL(page.url()).hash, '', 'Outside click activated a link behind the menu');
        }
        await summary.click();
        await menu.getByRole('link', { name: /Work/ }).click();
        assert(!(await menu.evaluate(el => el.open)), 'Menu did not close after picking a link');
        await menu.locator('a[href="#work"][aria-current]').waitFor({ state: 'attached' });
      } else if (expectedHorizontal && width === 1440) {
        // A partial wheel gesture should move the panel without skipping Intro.
        const step = await page.locator('#work').evaluate(el => el.getBoundingClientRect().top);
        assert(step >= height * 1.75 && step <= height * 2.25, 'Unexpected chapter scroll distance');
        const weighted = await page.evaluate(() => matchMedia('(pointer: fine)').matches);
        await page.mouse.wheel(0, 600);
        await page.waitForFunction(() => document.querySelector('.work-chapter').getBoundingClientRect().left < innerWidth * .9);
        if (weighted) {
          await page.waitForFunction(() => !document.documentElement.classList.contains('lenis-smooth'));
          const travel = await page.evaluate(() => scrollY);
          assert(travel >= 300 && travel <= 360, `Unexpected wheel travel: ${travel}`);
        }
        assert.equal(await page.locator('.chapter-nav [aria-current]').getAttribute('href'), '#main');
        await page.mouse.wheel(0, -600);
        await page.waitForFunction(() => scrollY === 0 && Math.abs(document.querySelector('.hero').getBoundingClientRect().left) < 1);

        // Tabbing to a control inside an offscreen panel brings it into view.
        await page.locator('.chapters a[href="#contact"]').first().focus();
        await page.waitForFunction(() => {
          const rect = document.querySelector('#about')?.getBoundingClientRect();
          const link = document.activeElement?.getBoundingClientRect();
          return rect && link && link.left >= 0 && link.right <= innerWidth;
        });
        const current = page.locator('.chapter-nav a[aria-current="location"]');
        await current.waitFor();
        await page.locator('.chapter-nav a[href="#work"]').click();
        await page.waitForFunction(() =>
          document.querySelector('.chapter-nav a[href="#work"]')?.getAttribute('aria-current') === 'location');
        await page.waitForFunction(() => {
          const nav = document.querySelector('.chapter-nav');
          const label = nav.querySelector('[aria-current]').getBoundingClientRect();
          const marker = nav.querySelector('.chapter-marker').getBoundingClientRect();
          return Math.abs(label.left + label.width / 2 - marker.left - marker.width / 2) < 1;
        });
      }
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
  console.log('Passed responsive chapter thresholds & navigation');
}

async function checkTerminalScroll(browser) {
  const { page, errors } = await openPage(browser, {
    width: 1440, height: 900, initScript: () => sessionStorage.setItem('fidzpolio.channel00', 'open'),
  });
  try {
    await page.goto(origin + '/#playground');
    await page.locator('.chapters.is-horizontal .open-terminal').click();
    const log = page.getByRole('log', { name: 'Terminal output' });
    await log.hover();
    const start = await page.evaluate(() => scrollY);
    const weighted = await page.evaluate(() => matchMedia('(pointer: fine)').matches);
    const wheel = async delta => {
      // Firefox keeps native wheel events on the same scroller for a gesture.
      if (!weighted) await page.waitForTimeout(1600);
      await page.mouse.wheel(0, delta);
    };
    const scrollPage = async direction => {
      await wheel(direction * 320);
      await page.waitForFunction(({ start, direction }) => (scrollY - start) * direction > 100 &&
        !document.documentElement.classList.contains('lenis-smooth'), { start, direction });
      if (weighted) {
        const distance = await page.evaluate(start => Math.abs(scrollY - start), start);
        assert(Math.abs(distance - 176) < 5, 'Wheel over terminal bypassed the chapter glide');
      }
      await waitSettled(page);
      await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), start);
      await page.waitForFunction(() => Math.abs(document.querySelector('.playground').getBoundingClientRect().x) < 1);
    };
    assert(await log.evaluate(el => el.scrollHeight === el.clientHeight));
    await scrollPage(1);

    const input = page.locator('#channel-command');
    for (const command of ['skills', 'projects', 'neofetch']) {
      await input.fill(command);
      await input.press('Enter');
    }
    await log.hover();
    const bottom = await log.evaluate(el => el.scrollTop);
    assert(bottom > 0);
    await scrollPage(1);
    await wheel(-120);
    await page.waitForFunction(bottom => document.querySelector('[data-terminal-log]').scrollTop < bottom, bottom);
    assert.equal(await page.evaluate(() => scrollY), start, 'Transcript scrolling moved the page');
    await log.evaluate(el => { el.scrollTop = 0; });
    await scrollPage(-1);
    assert.deepEqual(errors, []);
    console.log('Passed terminal wheel and chapter scroll checks');
  } finally {
    await page.close();
  }
}

async function checkPlaygroundScroll(browser) {
  const { page, errors } = await openPage(browser, { width: 1920, height: 1080 });
  try {
    await page.goto(origin + '/#playground');
    await page.locator('.chapters.is-horizontal').waitFor();
    await waitSettled(page);
    await page.waitForFunction(() => Math.abs(document.querySelector('.playground').getBoundingClientRect().left) < 1);
    const flyingPiko = page.locator('.playground .chapter-mascot');
    assert.equal(await flyingPiko.locator('button').count(), 0);
    const head = flyingPiko.locator('[data-bounce]');
    await page.waitForFunction(() =>
      document.querySelector('.playground [data-flying] [data-bounce]')?.getAnimations()
        .some(animation => animation.playState === 'running' && animation.effect.getTiming().iterations === Infinity));
    const pose = await head.evaluate(el => getComputedStyle(el).transform);
    await page.waitForFunction(previous =>
      getComputedStyle(document.querySelector('.playground [data-bounce]')).transform !== previous, pose);
    const wave = await flyingPiko.locator('[data-stream]').evaluateAll(columns =>
      new Set(columns.map(column => getComputedStyle(column).transform)).size);
    assert(wave > 1, 'The trail should follow Piko in a wave');
    const trail = await flyingPiko.locator('[data-trail]').boundingBox();
    assert(trail.x + trail.width < (await page.locator('#play-monitor').boundingBox()).x, 'Trail overlaps monitor');
    const squarePixels = await flyingPiko.locator('[data-trail] :is(path, rect):not([data-glint])').evaluateAll(pixels =>
      pixels.length > 0 && pixels.every(pixel => pixel.getBBox().width === pixel.getBBox().height));
    assert(squarePixels, 'Each color block in the flight trail should be square');
    const start = await page.evaluate(() => scrollY);
    const step = await page.locator('#about').evaluate(el => el.getBoundingClientRect().top);
    const move = async fraction => {
      await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), start + step * fraction);
      await waitSettled(page);
    };
    // Scrub back into the entrance. The trail unrolls without squashing its pixels.
    const flightX = await flyingPiko.evaluate(el => el.getBoundingClientRect().x);
    await move(-0.54);
    await page.waitForFunction(() => {
      const columns = document.querySelectorAll('.playground [data-stream]');
      return getComputedStyle(columns[0]).opacity === '1' && getComputedStyle(columns[columns.length - 1]).opacity === '0';
    });
    assert((await flyingPiko.boundingBox()).x > flightX, 'Piko should enter from the right');
    // Reversing past the heading must reset the entire stagger, including the last letter.
    await page.waitForFunction(() => {
      const letters = document.querySelectorAll('#play-title .title-char');
      return letters.length && Array.from(letters).every(letter => getComputedStyle(letter).opacity === '0');
    });
    assert(await page.locator('#play-monitor').evaluate(el => {
      const style = getComputedStyle(el);
      return style.opacity === '1' && style.transform === 'none';
    }), 'The monitor should travel with its panel without a second entrance');
    await move(0);
    await page.waitForFunction(() => Math.abs(document.querySelector('.playground').getBoundingClientRect().x) < 1);
    // Native scrolling has a longer reading pause and a trailing scrub tween.
    const weighted = await page.evaluate(() => matchMedia('(pointer: fine)').matches);
    await move(weighted ? 0.02 : 0.05);
    assert(Math.abs((await page.locator('.playground').boundingBox()).x) < 1, 'Playground lost its reading pause');
    await move(weighted ? 0.04 : 0.1);
    await page.waitForFunction(() => document.querySelector('.playground').getBoundingClientRect().x < -5);
    const gap = await page.evaluate(() =>
      document.querySelector('.about-chapter').getBoundingClientRect().left -
      document.querySelector('.playground').getBoundingClientRect().right);
    assert(Math.abs(gap) < 1, 'Playground and About moved out of sync');
    // Only the end of the wave remains on screen during this part of the slide.
    await move(weighted ? 0.4 : 0.445);
    await page.waitForFunction(() =>
      document.querySelector('.playground .chapter-mascot').getBoundingClientRect().right < 0 &&
      document.querySelector('.playground [data-trail]').getBoundingClientRect().right > 0);
    const tip = flyingPiko.locator('[data-stream]').last();
    const before = await tip.evaluate(el => getComputedStyle(el).transform);
    await page.waitForFunction(previous => {
      const columns = document.querySelectorAll('.playground [data-stream]');
      const last = columns[columns.length - 1];
      return last.getBoundingClientRect().right > 0 && last.getAnimations().some(a => a.playState === 'running') &&
        getComputedStyle(last).transform !== previous;
    }, before);
    await move(0);
    await page.waitForFunction(() => Math.abs(document.querySelector('.playground').getBoundingClientRect().x) < 1);
    // The blast and the assembled cells must follow the scroll in both directions.
    const fuseLit = () => page.waitForFunction(() =>
      getComputedStyle(document.querySelector('.portrait-seed')).visibility === 'visible' &&
      getComputedStyle(document.querySelector('.portrait-burst')).visibility === 'hidden');
    const airborne = () => page.waitForFunction(() =>
      getComputedStyle(document.querySelector('.portrait-seed')).visibility === 'hidden' &&
      getComputedStyle(document.querySelector('.portrait-burst')).visibility === 'visible' &&
      document.querySelector('.portrait-burst [data-pieces]').getAttribute('d') &&
      !document.querySelector('#portrait-assembly path').getAttribute('d'));
    await move(.48);
    await fuseLit();
    await move(.59);
    await airborne();
    const lead = page.locator('.bio-lead');
    assert.equal(await lead.evaluate(el => getComputedStyle(el).opacity), '0', 'Bio started before the column entered');
    await move(.75);
    const assembling = () => page.waitForFunction(() =>
      document.querySelector('#portrait-assembly path').getAttribute('d') &&
      document.querySelector('.portrait-burst [data-pieces]').getAttribute('d'));
    await assembling();
    // The name is still rising when the lead appears. Actions follow last.
    await page.waitForFunction(() => {
      const letters = document.querySelectorAll('#about-title .title-char');
      const lead = document.querySelector('.bio-lead');
      return lead.getBoundingClientRect().left < innerWidth && Number(getComputedStyle(lead).opacity) > 0 &&
        letters[0].getBoundingClientRect().top < letters[letters.length - 1].getBoundingClientRect().top &&
        getComputedStyle(document.querySelector('.bio-actions')).opacity === '0';
    });
    // Let ScrollTrigger's debounced resize refresh seek back to this frame.
    await page.setViewportSize({ width: 1920, height: 1076 });
    await page.waitForTimeout(350);
    await assembling();
    await move(.59);
    await airborne();
    await move(.48);
    await fuseLit();
    assert.equal(await lead.evaluate(el => getComputedStyle(el).opacity), '0', 'Bio did not reverse with scrolling');
    await move(1);
    await page.locator('.playground [data-flying]').waitFor({ state: 'detached' });
    await page.waitForFunction(() =>
      Math.abs(document.querySelector('.about-chapter').getBoundingClientRect().x) < .01 &&
      document.querySelector('.portrait-photo img').naturalWidth > 0);
    assert.equal(await page.locator('.portrait-art').evaluate(el => getComputedStyle(el).clipPath), 'none');
    await page.locator('.portrait-burst').waitFor({ state: 'hidden' });
    await page.locator('.portrait-seed').waitFor({ state: 'hidden' });
    assert.equal(await page.locator('.bio-actions').evaluate(el => getComputedStyle(el).opacity), '1');
    const photo = page.locator('.portrait-photo');
    const box = await photo.boundingBox();
    const point = (x, y) => [box.x + box.width * x / 100, box.y + box.width * y / 100];
    await page.mouse.move(...point(50, 12));
    await page.locator('.portrait-photo[data-color=true]:not([data-wave])').waitFor();
    await page.mouse.click(...point(50, 32));
    assert.equal(await photo.getAttribute('aria-pressed'), null);
    await page.mouse.move(...point(90, 40));
    await page.locator('.portrait-photo[data-color=false]:not([data-wave])').waitFor();
    await page.mouse.move(...point(76, 92));
    await page.locator('.portrait-photo[data-color=true]').waitFor();
    await page.mouse.move(...point(70, 92));
    await page.locator('.portrait-photo[data-color=false]').waitFor();

    const piko = page.locator('.portrait-piko button');
    const target = await piko.boundingBox();
    // Approach from outside the button, then catch Piko without chasing the artwork.
    await page.mouse.move(target.x + target.width * 1.15, target.y + target.height / 2);
    await page.waitForFunction(() => {
      const actor = document.querySelector('.portrait-piko');
      const inset = actor.getBoundingClientRect().x - actor.querySelector('.portrait-peek').getBoundingClientRect().x;
      return inset > actor.offsetWidth * .18;
    });
    const hidden = await piko.boundingBox();
    assert(Object.keys(target).every(key => Math.abs(hidden[key] - target[key]) < .5),
      'Hiding must leave the button in place');
    await piko.click();
    assert.equal(await piko.getAttribute('aria-pressed'), 'true');
    const dot = page.locator('.bio-dot');
    await dot.hover();
    await page.locator('.bio-dot[data-awake]').waitFor();
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.portrait-peek')).transform === 'none');
    await page.mouse.move(1, 1);
    await page.locator('.bio-dot[data-awake]').waitFor({ state: 'detached' });
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  console.log('Passed Playground reading pause, transition to About and portrait hover interactions');
}

async function checkLedgerChat(browser) {
  const { page, errors } = await openPage(browser, { width: 1350, height: 700 });
  try {
    await page.goto(origin + '/');
    await page.locator('.hero__idea:enabled').waitFor();
    const launcher = page.getByRole('button', { name: 'Ask Piko about Hafidz' });
    const field = page.locator('.ledger-field__effects');
    const changed = () => field.evaluate(async canvas => {
      const before = canvas.toDataURL();
      await new Promise(resolve => setTimeout(resolve, 350));
      return before !== canvas.toDataURL();
    });
    await launcher.press('Enter');
    await page.locator('dialog:modal').waitFor();
    await page.waitForTimeout(850);
    assert(await changed(), 'Ledger froze behind Ask Piko');
    // Send input directly to the inert hero to test the field independently of the backdrop.
    const pointer = { clientX: 120, clientY: 320 };
    const hero = page.locator('.hero');
    await hero.dispatchEvent('pointermove', pointer);
    await hero.dispatchEvent('click', pointer);
    await page.waitForTimeout(400);
    const leftActive = () => field.evaluate(canvas =>
      canvas.getContext('2d').getImageData(0, 0, canvas.width / 4, canvas.height).data.some(Boolean));
    assert.equal(await leftActive(), false, 'The canvas responded to input through the chat');
    await page.keyboard.press('Escape');
    await page.locator('dialog[aria-labelledby="chat-title"]').waitFor({ state: 'hidden' });
    await hero.dispatchEvent('pointermove', pointer);
    await page.waitForTimeout(550);
    assert(await leftActive(), 'Ledger did not resume following the pointer');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await launcher.press('Enter');
    await page.locator('dialog:modal').waitFor();
    await waitSettled(page);
    assert.equal(await changed(), false, 'Ask Piko should respect reduced motion');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  console.log('Passed Ledger motion and input handling with Ask Piko');
}

async function checkMobileHeader(browser) {
  for (const [width, height, reducedMotion] of [[390, 844, 'no-preference'], [320, 568, 'reduce']]) {
    const { page, errors } = await openPage(browser, {
      width, height, reducedMotion,
      initScript: () => sessionStorage.setItem('fidzpolio.channel00', 'open'),
    });
    try {
      await page.goto(origin + '/');
      await page.locator('.discovery a').waitFor();
      await waitSettled(page);
      const scrollTo = y => page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), y);
      const headerBackground = () => page.locator('.site-header').evaluate(el => getComputedStyle(el, '::before').backgroundColor);
      assert.equal(await headerBackground(), 'rgba(0, 0, 0, 0)', 'The hero pixel field should reach behind the header');
      const checkHeader = visible => page.waitForFunction(show =>
        ['.brand', '.chapter-menu summary', '[aria-haspopup="dialog"][aria-expanded]'].every(selector => {
          const rect = document.querySelector(selector).getBoundingClientRect();
          return show ? rect.top >= 0 : rect.bottom <= 0;
        }), visible);
      const title = await page.locator('.hero__title').boundingBox();
      const hint = await page.locator('.discovery a').boundingBox();
      assert(hint.y > title.y && hint.y < title.y + title.height, 'Channel 00 should sit beside the headline');
      const intro = await page.locator('.hero__aside p').boundingBox();
      const [work, view, download] = await page.locator('.hero__cta a').evaluateAll(links =>
        links.map(link => link.getBoundingClientRect().toJSON()));
      assert(Math.abs(title.x - intro.x) < 1 && Math.abs(title.x - work.x) < 1, 'Mobile hero should align left');
      assert(Math.abs(work.y - view.y) < 1 && view.y === download.y && work.right < view.x && view.right < download.x,
        'Hero actions should share a row');
      assert(Math.min(work.height, view.height, download.height, download.width) >= 44 && download.right <= width,
        'Hero actions should fit and be tappable');
      await scrollTo(120);
      await checkHeader(false);
      await scrollTo(117);
      await waitSettled(page);
      assert((await page.locator('.brand').boundingBox()).y < 0, 'A tiny reversal should not reveal the header');
      await scrollTo(80);
      await checkHeader(true);
      await page.locator('.chapter-menu summary').tap();
      await page.locator('.chapter-menu[open]').waitFor({ state: 'attached' });
      await scrollTo(220);
      await waitSettled(page);
      await checkHeader(true);
      await page.locator('.chapter-menu summary').tap();

      const play = await page.locator('.playground').evaluate(el => el.getBoundingClientRect().top + scrollY);
      await scrollTo(play + 100);
      // The header can already be hidden after closing the menu. Let this scroll register before reversing.
      await waitSettled(page);
      await checkHeader(false);
      await scrollTo(play);
      await checkHeader(true);
      assert.notEqual(await headerBackground(), 'rgba(0, 0, 0, 0)', 'The Playground header needs its solid background');
      const antenna = page.locator('.playground .chapter-mascot [data-tip]');
      await antenna.waitFor();
      const edge = await page.locator('.site-header').evaluate(el => parseFloat(getComputedStyle(el, '::before').height));
      assert((await antenna.boundingBox()).y >= edge, 'Returning header covers the Playground antenna');
      const trail = page.locator('.playground [data-trail]');
      if (reducedMotion === 'reduce') {
        assert(await trail.isHidden(), 'Reduced motion should omit the flight trail');
      } else {
        await page.locator('.playground [data-flying]').waitFor();
        const box = await trail.boundingBox();
        assert(box.x + box.width <= width, 'Flight trail clipped on mobile');
      }
      const menu = page.locator('.chapter-menu');
      await menu.locator('summary').tap();
      await menu.locator('[href="#playground"][aria-current]').waitFor();
      assert(await menu.locator('nav').evaluate(el => el.scrollWidth <= el.clientWidth), 'Active Playground clips');
      const ask = menu.getByRole('button', { name: 'Ask Piko' });
      await ask.waitFor();
      const box = await ask.boundingBox();
      assert(box.height >= 44 && box.y + box.height <= height, 'AI button should fit above the bottom edge');
      await ask.tap();
      await page.locator('dialog[open]').waitFor();
      assert(!(await menu.evaluate(el => el.open)));
      await page.keyboard.press('Escape');
      assert(await menu.locator('summary').evaluate(el => document.activeElement === el));
      await page.goto(origin + '/work/' + studies[0].slug + '/');
      await menu.locator('summary').tap();
      await ask.waitFor();
      await menu.locator('a[href="/#work"]').tap();
      await page.waitForURL(origin + '/#work');
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
  console.log('Passed mobile header direction, menu, Channel 00 & mascot clearance');
}

async function checkSelectedWorkInteractions(browser) {
  const { page, errors } = await openPage(browser, { width: 1440, height: 900 });
  try {
    await page.goto(origin + '/#work');
    await waitSettled(page);
    await assertPureWebPreviews(page, '.project-preview', 'Selected Work');
    await assertNoNestedInteractive(page, '/');

    const options = page.locator('.project-option');
    assert.equal(await options.count(), selected.length);
    await options.first().focus();
    if (selected.length >= 2) {
      await page.keyboard.press('ArrowDown');
      await page.locator(`#project-${selected[1].slug}[data-selected="true"]`).waitFor();
      await page.keyboard.press('End');
      await page.locator(`#project-${selected.at(-1).slug}[data-selected="true"]`).waitFor();
      await page.keyboard.press('Home');
      await page.locator(`#project-${selected[0].slug}[data-selected="true"]`).waitFor();
      await page.keyboard.press('ArrowUp');
      await page.locator(`#project-${selected.at(-1).slug}[data-selected="true"]`).waitFor();
      await page.keyboard.press('Home');
      await page.locator(`#project-${selected[0].slug}[data-selected="true"]`).waitFor();

      // Focusing a control inside the active preview prevents hover on another option from replacing it.
      const firstControl = page.locator(`#project-${selected[0].slug} .art button`).first();
      await firstControl.focus();
      await options.nth(1).hover({ position: { x: 20, y: 20 } });
      await page.waitForTimeout(200);
      assert.equal(await page.locator(`#project-${selected[0].slug}`).getAttribute('data-selected'), 'true');
    }

    for (const [index, project] of selected.entries()) {
      await options.nth(index).press('Enter');
      const card = page.locator(`#project-${project.slug}`);
      await card.waitFor();
      if (project.preview === 'terminal') {
        await card.getByRole('button', { name: 'services' }).click();
        await card.getByText('failed_services', { exact: false }).waitFor();
        await card.getByText('OK', { exact: true }).waitFor();
        await card.getByRole('button', { name: 'flakes' }).click();
        await card.getByText('flake_inputs', { exact: false }).waitFor();
        await card.getByText('SYNC', { exact: true }).waitFor();
        await card.getByRole('button', { name: 'readiness' }).click();
        await card.getByText('GO', { exact: true }).waitFor();
      } else if (project.preview === 'desktop') {
        await card.getByRole('button', { name: 'Files' }).click();
        assert.match(await card.locator('[aria-pressed="true"]').textContent(), /Files/);
        await page.keyboard.press('Escape');
        const toggle = card.locator('[aria-expanded]');
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
        assert(await toggle.evaluate(el => document.activeElement === el));
        await page.keyboard.press('Enter');
        assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
      } else if (project.preview === 'server') {
        const before = await card.locator('[role="status"]').textContent();
        await card.getByRole('button', { name: /Next drive/ }).click();
        const after = await card.locator('[role="status"]').textContent();
        assert.notEqual(before, after, 'Server preview did not cycle drives');
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  console.log('Passed Selected Work keyboard, hover-lock & demo interactions');
}

async function checkPortrait(browser) {
  const { page, errors } = await openPage(browser, { width: 360, height: 780 });
  try {
    await page.goto(origin + '/#about');
    await waitSettled(page);
    const photo = page.locator('.portrait-photo');
    const piko = page.locator('.portrait-piko button');
    await page.waitForFunction(() => document.querySelector('.portrait-photo img')?.naturalWidth > 0);
    // Observe the actual tap in the same task as the React click handler.
    // Sampling after tap() can miss a short animation on slower CI hosts.
    const tracks = await page.evaluateHandle(() => {
      const observed = [];
      document.addEventListener('click', event => {
        if (!event.target.closest('.portrait')) return;
        const animations = document.querySelector('.portrait-art').getAnimations({ subtree: true });
        // The global reduced-motion rule creates 0.01ms CSS transitions.
        observed.push(animations.filter(a => !(a instanceof CSSTransition)).map(a => a.effect.target).map(el =>
          el.hasAttribute('data-ripple') ? 'ripple' : el.hasAttribute('data-delivery') ? 'heart' : 'other'));
      });
      return observed;
    });
    const portrait = photo.locator('img');
    assert.equal(await portrait.getAttribute('src'), '/portraits/hafidz.webp');
    assert.equal(await page.locator('[data-photobomb]').count(), 0, 'Photobomb requires Channel 00');
    await page.getByRole('heading', { name: /Hi, I’m Hafidz\./i }).waitFor();
    await photo.tap();
    assert.equal(await photo.getAttribute('data-color'), 'false');
    await photo.tap();
    assert.equal(await photo.getAttribute('data-color'), 'false');
    await photo.press('Enter');
    await page.waitForFunction(() => !document.querySelector('[data-ripple]').getAnimations().length);
    assert(await photo.evaluate(el => getComputedStyle(el).filter.includes('grayscale')));
    const box = await piko.boundingBox();
    assert(box.width >= 44 && box.height >= 44);
    await piko.tap();
    await page.locator('.portrait-piko [aria-pressed=true]').waitFor();
    assert.equal(await portrait.getAttribute('src'), '/portraits/hafidz.webp');
    await piko.press('Space');
    assert.equal(await piko.getAttribute('aria-pressed'), 'false');
    const observed = await tracks.jsonValue();
    for (const animations of observed.slice(0, 3)) {
      assert.deepEqual(animations, ['ripple', 'ripple', 'ripple'], 'Each activation restarts one background ripple');
    }
    assert(observed[3].includes('heart'), 'Piko should launch a heart');
    assert.deepEqual(observed[4], [], 'Keyboard heart toggle should settle immediately');

    const dot = page.locator('.bio-dot');
    await dot.tap();
    const eyes = () => dot.evaluate(el => getComputedStyle(el, '::after').animationName);
    assert.equal(await eyes(), 'dot-blink');
    await page.locator('.bio-dot[data-awake]').waitFor({ state: 'detached' });

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await dot.tap();
    assert.equal(await dot.getAttribute('data-awake'), '');
    assert.equal(await eyes(), 'none', 'Eyes stay still in reduced motion');
    await photo.tap();
    await piko.tap();
    assert.equal(await page.locator('.portrait-piko').getAttribute('data-shy'), null);
    assert.equal(await photo.getAttribute('data-color'), 'false');
    assert.equal(await piko.getAttribute('aria-pressed'), 'true');
    assert.deepEqual((await tracks.jsonValue()).slice(-2), [[], []], 'Reduced motion skips both effects');
    await tracks.dispose();
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  console.log('Passed About portrait ripple, touch, keyboard and Piko heart toggle');
}

async function checkPhotobomb(browser) {
  const { page, errors } = await openPage(browser, {
    width: 390, height: 844,
    initScript: () => sessionStorage.setItem('fidzpolio.channel00', 'open'),
  });
  try {
    const piko = page.locator('.portrait-piko');
    const route = piko.locator('.portrait-route');
    const jump = id => page.evaluate(id => document.getElementById(id).scrollIntoView({ behavior: 'instant' }), id);
    await page.clock.install();
    await page.goto(origin + '/');
    await page.locator('[data-photobomb=waiting]').waitFor({ state: 'attached' });
    await waitSettled(page);
    // A jump past About can complete the reveal while the portrait is offscreen.
    await jump('contact');
    await page.locator('.portrait-art[data-revealed=true]').waitFor({ state: 'attached' });
    assert.equal(await piko.getAttribute('data-photobomb'), 'waiting');

    // Sample the wink itself, even on hosts too slow to poll a brief pose.
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
    await jump('about');
    await page.locator('[data-photobomb=playing]').waitFor({ state: 'attached' });
    await page.clock.runFor(280);
    const photo = await page.locator('.portrait-art').boundingBox();
    const actor = await route.boundingBox();
    assert(actor.x < photo.x + photo.width * .25, 'Piko should peek from the left shoulder');
    await page.clock.runFor(500);
    await page.clock.resume();
    await page.locator('[data-photobomb]').waitFor({ state: 'detached' });
    assert.equal(await route.evaluate(el => getComputedStyle(el).transform), 'none');
    assert.equal(await piko.locator('button').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => sessionStorage.getItem('fidzpolio.channel00.photobomb')), 'seen');

    await page.reload();
    await page.locator('.portrait-piko [aria-pressed=true]').waitFor();
    await waitSettled(page);
    await jump('about');
    await page.locator('.portrait-art[data-revealed=true]').waitFor({ state: 'attached' });
    assert.equal(await piko.getAttribute('data-photobomb'), null, 'Reload must not replay the photobomb');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  console.log('Passed Channel 00 shoulder peek, offscreen entry and once-per-tab playback');
}

async function checkDiscoveryAndChannel00(browser, reducedMotion = 'no-preference') {
  const size = reducedMotion === 'reduce' ? { width: 1024, height: 680 } : { width: 1440, height: 900 };
  const { page, errors } = await openPage(browser, { ...size, reducedMotion });
  try {
    await page.goto(origin + '/');
    await waitSettled(page);
    const word = page.locator('.hero__idea:enabled');
    // Avoid auto-scrolling the button into view while it is still behind its entrance mask.
    await word.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
    const label = word.locator('.sr-only');
    assert.equal(await label.textContent(), 'ideas');
    assert.equal(await page.locator('.discovery a').count(), 0);
    assert.equal(await page.locator('.discovery-meter').count(), 0);

    await word.click();
    await page.waitForFunction(() => document.querySelector('.hero__idea .sr-only')?.textContent === 'bugs');
    assert.equal(await page.locator('.discovery-meter i[data-lit="true"]').count(), 1);

    await word.click();
    await page.waitForFunction(() => document.querySelector('.hero__idea .sr-only')?.textContent === 'hacks');
    assert.equal(await page.locator('.discovery-meter i[data-lit="true"]').count(), 2);
    assert.match(await page.locator('#play-monitor').textContent(), /2\/4/);

    await word.click();
    await page.waitForFunction(() => document.querySelector('.hero__idea .sr-only')?.textContent === 'fixes');
    assert.equal(await page.locator('.discovery-meter i[data-lit="true"]').count(), 3);
    assert.match(await page.locator('#play-monitor').textContent(), /3\/4/);

    await word.click();
    await page.waitForFunction(() => document.querySelector('.hero__idea .sr-only')?.textContent === 'ideas');
    const ch00 = page.locator('.discovery a');
    await ch00.waitFor();
    assert.equal(await page.evaluate(() => scrollY), 0, 'Unlocking Channel 00 scrolled away from Intro');
    assert.equal(await page.locator('.site-footer [data-bulb]').count(), 1);

    await ch00.click();
    const input = page.locator('#channel-command');
    await input.waitFor();
    const log = page.getByRole('log', { name: 'Terminal output' });
    for (const [cmd, expected] of [
      ['whoami', /software developer from Indonesia/],
      ['skills', /NixOS/],
      ['projects', new RegExp(studies[0].title)],
      ['help', /achievements.*clear/],
      ['nope', /Unknown command/],
    ]) {
      await input.fill(cmd);
      await input.press('Enter');
      assert.match(await log.textContent(), expected);
    }
    await input.press('ArrowUp');
    assert.equal(await input.inputValue(), 'nope');
    await input.press('ArrowUp');
    assert.equal(await input.inputValue(), 'help');
    await input.press('ArrowDown');
    assert.equal(await input.inputValue(), 'nope');

    await input.fill('clear');
    await input.press('Enter');
    assert.equal((await log.textContent()).trim(), '');

    await input.fill('projects');
    await input.press('Enter');
    await log.getByRole('link', { name: new RegExp(studies[0].title) }).click();
    await page.waitForURL(url => url.pathname === `/work/${studies[0].slug}/`);
    await page.goBack();
    await page.waitForURL(url => url.pathname === '/');
    await page.locator('.open-terminal').waitFor();

    // Reload preserves Channel 00 unlock in sessionStorage.
    await page.reload();
    await waitSettled(page);
    await page.locator('.discovery a').waitFor();
    const terminal = page.locator('.channel-footer').getByRole('button', { name: 'Open Terminal 00' });
    assert((await terminal.boundingBox()).height >= 44);
    await terminal.click();
    await input.waitFor();
    await input.fill('exit');
    await input.press('Enter');
    await page.locator('.open-terminal').waitFor();
    assert(await page.locator('.open-terminal').evaluate(el => document.activeElement === el));

    await page.evaluate(() => document.getElementById('about').scrollIntoView({ behavior: 'instant' }));
    await page.locator('.portrait-piko [aria-pressed=true]').waitFor();
    if (reducedMotion === 'reduce') {
      assert.equal(await page.locator('[data-photobomb]').count(), 0);
      assert.equal(await page.evaluate(() => sessionStorage.getItem('fidzpolio.channel00.photobomb')), null);
    } else {
      await page.locator('[data-photobomb=playing]').waitFor();
      await page.locator('.portrait-piko button').click();
      assert.equal(await page.locator('[data-photobomb]').count(), 0);
      assert.equal(await page.locator('.portrait-piko button').getAttribute('aria-pressed'), 'false');
    }
    const photo = page.locator('.portrait-photo');
    assert.equal(await photo.getAttribute('data-color'), 'false');
    await photo.hover();
    await page.waitForFunction(() => {
      const target = document.querySelector('.portrait-photo:not([data-wave])');
      return target && getComputedStyle(target).filter === 'none';
    });
    assert.equal(await photo.locator('img').getAttribute('src'), '/portraits/hafidz.webp');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  console.log(`Passed hero word cycle & Channel 00 (${reducedMotion})`);
}

async function checkAchievements(browser) {
  for (const blocked of [false, true]) {
    const { page, errors } = await openPage(browser, {
      width: 320, height: 568, reducedMotion: 'reduce',
      initScript: blocked ? () => {
        Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } });
      } : undefined,
    });
    try {
      const localTime = hour => page.evaluate(value => new Date(2026, 0, 1, value).getTime(), hour);
      await page.clock.setFixedTime(await localTime(4));
      await page.goto(origin + '/#main');
      const word = page.locator('.hero__idea:enabled');
      for (let step = 0; step < 4; step++) await word.tap();
      await page.locator('.discovery a').tap();
      const counter = count => page.getByRole('button', { name: `Achievements, ${count} of 5 unlocked` });
      await counter(1).tap();
      const list = page.getByRole('list', { name: 'Achievements' }).last();
      assert.equal(await list.locator('li').count(), 5);
      assert.match(await list.locator('[data-earned=true]').innerText(), /Curious Mind/);
      assert(await list.evaluate(el => {
        const log = el.closest('[role=log]').getBoundingClientRect();
        const box = el.getBoundingClientRect();
        return box.top >= log.top && box.bottom <= log.bottom && box.left >= 0 && box.right <= innerWidth;
      }), 'Achievement list was clipped');

      // The automatic heart after the hero cycle is not a manual discovery.
      const heart = page.locator('.portrait-piko button');
      await heart.tap();
      await heart.tap();
      await counter(2).waitFor();
      assert.equal(await list.locator('[data-earned=true]').count(), 2);
      await page.getByRole('button', { name: 'Exit terminal' }).tap();
      await page.locator('.open-terminal').tap();
      await counter(2).waitFor();
      if (!blocked) {
        await page.goto(origin + '/missing-route/');
        await page.waitForFunction(() => localStorage.getItem('fidzpolio.achievements.lost') === '1');
        await page.clock.setFixedTime(await localTime(1));
        await page.goto(origin + '/#playground');
        await page.locator('.open-terminal').tap();
        await counter(5).waitFor();
        const input = page.locator('#channel-command');
        await input.fill(' ACHIEVEMENTS ');
        await input.press('Enter');
        assert.equal(await list.locator('[data-earned=true]').count(), 5);
        assert.match(await list.innerText(), /Pixel Hunter/);
        assert.equal(await list.getByRole('link', { name: /Boot/ }).getAttribute('href'), '/pikoos/');
        await input.fill('help');
        await input.press('Enter');
        assert.match(await page.locator('[data-terminal-log]').innerText(), /pikoos/);
        await input.fill('clear');
        await input.press('Enter');
        await counter(5).waitFor();
        await page.evaluate(() => sessionStorage.removeItem('fidzpolio.channel00'));
        await page.reload();
        await page.locator('.hero__idea:enabled').waitFor({ state: 'attached' });
        assert.equal(await page.locator('.open-terminal').count(), 0, 'Badges must not unlock a new session');
      }
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
  console.log('Passed hidden achievements, night visits, persistence and blocked storage');
}

async function checkTerminalSessions(browser) {
  for (const os of [false, true]) {
    const { page, errors } = await openPage(browser, {
      width: 320, height: 740, reducedMotion: 'reduce',
      initScript: () => {
        sessionStorage.setItem('fidzpolio.channel00', 'open');
        for (const id of ['channel', 'heart', 'night', 'lost']) localStorage.setItem('fidzpolio.achievements.' + id, '1');
      },
    });
    try {
      await page.goto(origin + (os ? '/pikoos/' : '/#playground'));
      if (!os) await page.locator('.open-terminal').click();
      const input = page.getByRole('textbox', { name: 'Terminal command' });
      const log = page.locator(os ? '.piko-term-log' : '[data-terminal-log]');
      const latest = log.locator(':scope > div').last();
      await input.waitFor();
      await waitSettled(page);
      const run = async cmd => {
        await input.fill(cmd);
        await input.press('Enter');
      };
      const focused = locator => locator.evaluate(el => el === document.activeElement);

      await run('echo first');
      await input.fill('c');
      await input.press('Tab');
      assert.match(await latest.innerText(), /cat.*cd/);
      await page.keyboard.press('Tab');
      assert(await focused(page.getByRole('button', { name: 'Run command', exact: true })));
      await input.fill('partial draft');
      await input.press('Shift+Tab');
      assert(!await focused(input), 'Shift+Tab must leave the terminal input');
      await input.press('ArrowUp');
      assert.equal(await input.inputValue(), 'echo first');
      await input.press('ArrowDown');
      assert.equal(await input.inputValue(), 'partial draft');
      await input.selectText();
      await input.press('Control+c');
      assert.equal(await input.inputValue(), 'partial draft', 'Copy must not cancel a selected draft');
      await input.press('End');
      await input.press('Control+c');
      assert.equal(await input.inputValue(), '');

      await run('cls');
      assert.equal(await log.textContent(), '');
      await run('history');
      assert.deepEqual(await latest.locator('span:nth-child(2)').allTextContents(), ['echo first', 'cls', 'history']);
      await input.press('Control+l');
      assert.equal(await log.textContent(), '');
      await input.press('ArrowUp');
      assert.equal(await input.inputValue(), 'history');

      await run('ls -la');
      assert.match(await latest.innerText(), /\.bash_history/);
      await run('tree');
      assert.equal((await latest.innerText()).includes('docs/'), os);
      await run('ls docs');
      assert.match(await latest.innerText(), os ? /note\.txt/ : /No such file/);
      await run('cd /home/guest/projects');
      await run('tree');
      assert.doesNotMatch(await latest.innerText(), /about\.txt|docs\//);
      assert((await latest.innerText()).includes(studies[0].slug));
      const slug = studies[0].slug;
      for (const path of ['', '../projects/', '~/projects/']) {
        await input.fill('cat ' + path + slug.slice(0, -1));
        await input.press('Tab');
        assert.equal(await input.inputValue(), 'cat ' + path + slug);
        await input.press('Enter');
        assert.equal(await latest.getByRole('link').getAttribute('href'), `/work/${slug}/`);
      }
      await run('cat ../.env');
      assert.match(await latest.innerText(), /SITE_MODE=static-export/);
      await run('cd ..');
      await run('pwd');
      assert.match((await latest.innerText()).trimEnd(), /\/home\/guest$/);

      if (os) {
        for (const invalid of ['constructor', '__proto__']) {
          await run('open ' + invalid);
          assert.match(await latest.innerText(), /Try: open/);
          await run('wallpaper ' + invalid);
          assert.match(await latest.innerText(), /Available:/);
          assert.equal(await page.locator('.pikoos-root').getAttribute('data-wallpaper'), 'night');
        }
      }

      await run('pikosay Hello');
      await run('sudo su');
      assert.equal(await page.locator('body').getAttribute('data-piko'), 'suspect');
      assert(await log.evaluate(el => el.scrollWidth <= el.clientWidth), 'Terminal output overflowed');
      const terminal = page.locator(os ? '.piko-term' : '.crt-screen').first();
      assert(await terminal.evaluate(el => {
        const bounds = el.getBoundingClientRect();
        return [...el.querySelectorAll('form button, .piko-term-chips button')].every(button => {
          const rect = button.getBoundingClientRect();
          // WebKit rounds fractional flex widths independently for each chip.
          return rect.left >= bounds.left - 0.5 && rect.right <= bounds.right + 0.5 &&
            rect.top >= bounds.top - 0.5 && rect.bottom <= bounds.bottom + 0.5;
        });
      }), 'Terminal controls clipped inside the window');
      await assertNoOverflow(page, 320, 'terminal session');
      await run('matrix');
      const stop = page.getByRole('button', { name: 'Stop [Esc]' });
      await stop.waitFor();
      await page.waitForFunction(() => document.activeElement?.textContent === 'Stop [Esc]');
      await input.evaluate(el => el.focus());
      assert(await focused(stop), 'Covered controls should be inert');
      await page.keyboard.press('Shift+Tab');
      assert(!await focused(stop));
      await page.keyboard.press('q');
      assert(await stop.isVisible(), 'Matrix captured a shortcut outside the terminal');
      await stop.press('Escape');
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Terminal command');
      await page.waitForFunction(() => !document.body.dataset.piko);
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
  console.log('Passed terminal history, focus, paths, command validation and Matrix checks');
}

async function checkPikoOS(browser) {
  const sitemap = readFileSync(resolve(root, 'sitemap.xml'), 'utf8');
  assert(!sitemap.includes('/pikoos'), 'Secret /pikoos/ route must stay out of sitemap.xml');

  const locked = await openPage(browser, { width: 390, height: 844, reducedMotion: 'reduce' });
  try {
    // Pin daytime so the locked-state check stays stable between 00:00 and 03:59.
    await locked.page.clock.setFixedTime(new Date(2026, 0, 1, 12).getTime());
    await locked.page.goto(origin + '/pikoos/');
    await locked.page.getByText('Locked · 0/5 achievements found').waitFor();
    assert.equal(await locked.page.getByRole('link', { name: /Back to portfolio/ }).getAttribute('href'), '/#playground');
    assert.equal(await locked.page.locator('.site-header').isVisible(), false);
    await assertNoOverflow(locked.page, 390, '/pikoos/ (locked)');
    await assertNoAxeViolations(locked.page, '/pikoos/ (locked)');
    assert.deepEqual(locked.errors, []);
  } finally {
    await locked.page.close();
  }

  const unlockAll = () => {
    for (const id of ['channel', 'heart', 'night', 'lost']) localStorage.setItem('fidzpolio.achievements.' + id, '1');
  };

  const desk = await openPage(browser, { width: 1440, height: 900, reducedMotion: 'reduce', initScript: unlockAll });
  try {
    await desk.page.goto(origin + '/pikoos/');
    await desk.page.locator('.piko-dock-item').first().waitFor();
    await desk.page.waitForFunction(() => !document.querySelector('.piko-boot'));
    assert.equal(await desk.page.locator('.piko-dock-item').count(), 7);
    assert.equal(await desk.page.locator('.site-header').isVisible(), false);
    await assertNoOverflow(desk.page, 1440, '/pikoos/ (desktop)');

    await desk.page.locator('.piko-win[aria-label="Projects"] .piko-exp-entry', { hasText: 'nixos-pulse' }).click();
    const gh = desk.page.locator('.piko-win[aria-label="Projects"] a', { hasText: 'GitHub' });
    assert.equal(await gh.getAttribute('target'), '_blank');
    assert.equal(await gh.getAttribute('rel'), 'noopener noreferrer');

    await desk.page.locator('#piko-cmd').fill('wallpaper cream');
    await desk.page.locator('#piko-cmd').press('Enter');
    assert.equal(await desk.page.locator('.pikoos-root').getAttribute('data-wallpaper'), 'cream');

    await desk.page.locator('.piko-win[aria-label="note.txt"] button', { hasText: 'ID' }).click();
    assert.match(await desk.page.locator('.piko-win[aria-label="note.txt"]').innerText(), /kelima rahasianya/);

    // First click focuses terminal (note.txt was focused above); second click minimizes it.
    await desk.page.locator('.piko-dock-item[data-dock-app="terminal"]').click();
    await desk.page.locator('.piko-dock-item[data-dock-app="terminal"]').click();
    assert.equal(await desk.page.locator('.piko-dock-item[data-dock-app="terminal"]').getAttribute('data-minimized'), 'true');
    await desk.page.locator('.piko-dock-item[data-dock-app="cv"]').click();
    await desk.page.locator('.piko-win[aria-label="CV Document"] a[download]').waitFor();
    await assertExternalLinksNewTab(desk.page, '/pikoos/ (desktop)');

    await desk.page.locator('.piko-dock-item[data-dock-app="game"]').click();
    await desk.page.getByRole('button', { name: 'Start game' }).click();
    assert.equal(await desk.page.locator('.piko-game-overlay').count(), 0);
    await desk.page.screenshot({ path: '.shots/pikoos-live-1440.png' });
    await assertNoAxeViolations(desk.page, '/pikoos/ (desktop)');
    assert.deepEqual(desk.errors, []);
  } finally {
    await desk.page.close();
  }

  const mob = await openPage(browser, { width: 390, height: 844, reducedMotion: 'reduce', initScript: unlockAll });
  try {
    await mob.page.goto(origin + '/pikoos/');
    await mob.page.waitForFunction(() => !document.querySelector('.piko-boot'));
    assert.equal(await mob.page.locator('.piko-dock-item:visible').count(), 5);
    await assertNoOverflow(mob.page, 390, '/pikoos/ (mobile)');
    await mob.page.screenshot({ path: '.shots/pikoos-live-390.png' });
    await assertNoAxeViolations(mob.page, '/pikoos/ (mobile)');
    assert.deepEqual(mob.errors, []);
  } finally {
    await mob.page.close();
  }
  console.log('Passed PikoOS gate, desktop apps, dock, game, accessibility and mobile layout');
}

async function checkPikoConsole(browser) {
  const { page, errors } = await openPage(browser, { width: 1440, height: 900, reducedMotion: 'reduce' });
  try {
    await page.goto(origin + '/#playground');
    await page.waitForFunction(() => Boolean(window.piko));
    const result = await page.evaluate(() => {
      const api = window.piko;
      if (!api) return { ok: false, reason: 'missing window.piko' };
      api.help();
      const badUnlock = api.unlock('invalid');
      const one = api.unlock('night');
      const afterOne = api.status().achievements;
      const all = api.unlockAll();
      api.channel00();
      const moodSet = api.mood('asleep');
      const moodDom = document.body.dataset.piko;
      const badMood = api.mood('invalid');
      const moodReset = api.mood('reset');
      const badScore = api.score(-5);
      const scoreOk = api.score(777);
      const savedScore = localStorage.getItem('fidzpolio.pikoos.catch.best');
      const muted = api.tvMute(true);
      const savedMute = localStorage.getItem('fidzpolio.tvMuted');
      const beforeReset = api.status();
      api.reset();
      const afterReset = api.status();
      return {
        ok: true, badUnlock, one, afterOne, all, moodSet, moodDom, badMood, moodReset,
        badScore, scoreOk, savedScore, muted, savedMute, beforeReset, afterReset,
        domAfterReset: document.body.dataset.piko ?? null,
      };
    });
    assert.equal(result.ok, true);
    assert.equal(result.badUnlock, false);
    assert.equal(result.one, true);
    assert.deepEqual(result.afterOne, ['night']);
    assert.equal(result.all.length, 5);
    assert(result.all.includes('hunter'));
    assert.equal(result.moodSet, 'asleep');
    assert.equal(result.moodDom, 'asleep');
    assert.equal(result.badMood, 'asleep');
    assert.equal(result.moodReset, 'idle');
    assert.equal(result.badScore, false);
    assert.equal(result.scoreOk, true);
    assert.equal(result.savedScore, '777');
    assert.equal(result.muted, true);
    assert.equal(result.savedMute, 'true');
    assert.equal(result.beforeReset.channel00, true);
    assert.deepEqual(result.afterReset.achievements, []);
    assert.equal(result.afterReset.channel00, false);
    assert.equal(result.afterReset.signalCatchBest, 0);
    assert.equal(result.afterReset.tvMuted, false);
    assert.equal(result.domAfterReset, null);
    await page.locator('[data-terminal-log]').waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  console.log('Passed window.piko browser console helper checks');
}

async function checkPlaygroundAndGuide(browser) {
  for (const [width, height] of [[1440, 900], [320, 568]]) {
    const { page, errors } = await openPage(browser, { width, height });
    try {
      await page.goto(origin + '/#playground');
      await waitSettled(page);
      await assertPureWebPreviews(page, '.crt-frame', 'Playground CRT');

      const buttons = page.locator('.channels button');
      const firstCount = await buttons.count();
      assert(firstCount >= 1);
      if (width === 1440 && firstCount >= 2) {
        await buttons.first().focus();
        await page.keyboard.press('ArrowRight');
        await page.waitForFunction(() => location.search.includes('channel='));
        const urlAfterRight = new URL(page.url()).searchParams.get('channel');
        assert.equal(urlAfterRight, lineup[1].slug);
        await page.keyboard.press('Home');
        assert.equal(new URL(page.url()).searchParams.get('channel'), lineup[0].slug);
        await page.keyboard.press('End');
        assert.equal(new URL(page.url()).searchParams.get('channel'), lineup.at(-1).slug);
        await page.keyboard.press('Home');
      }

      // CRT screen action changes state and resets when switching away and back.
      const screen = page.locator('.crt-screen .crt-art');
      const action = page.locator('.crt-controls button');
      assert.equal(await action.count(), 1, 'Keep a single action below the CRT screen');
      assert((await action.boundingBox()).height >= 44);
      assert((await action.innerText()).trim(), 'The screen action needs a visible label');
      const before = await screen.innerHTML();
      await action.click();
      const after = await screen.innerHTML();
      assert.notEqual(before, after, 'CRT screen action did not update the illustration');
      if (firstCount >= 2) {
        await buttons.nth(1).click();
        await buttons.first().click();
        assert.equal(await screen.innerHTML(), before, 'CRT action state did not reset after switching channels');
      }

      // Channel guide filtering and Tune in position consistency.
      await page.goto(origin + '/playground/');
      await waitSettled(page);
      await assertNoOverflow(page, width, '/playground/');
      await assertPureWebPreviews(page, '.guide-grid .crt-frame', '/playground/');
      await assertNoNestedInteractive(page, '/playground/');

      const search = page.getByLabel('Search channels');
      const target = lineup[Math.min(1, lineup.length - 1)];
      if (width === 1440) {
        await search.fill(target.name);
        assert.equal(await page.locator('.guide-grid li').count(), 1);
        assert.match(await page.locator('.guide-tools [role="status"]').textContent(), /1 channel/);
        await search.fill('zzzz-no-channel-match');
        assert.equal(await page.locator('.guide-grid li').count(), 0);
        await page.getByText(/No channels found/).waitFor();
        await page.getByRole('button', { name: 'Clear search' }).click();
        assert.equal(await page.locator('.guide-grid li').count(), lineup.length);
        assert(await search.evaluate(el => document.activeElement === el));
      }

      await page.locator(`#channel-${target.slug} .guide-tune`).click();
      await page.waitForURL(url => url.pathname === '/' && url.searchParams.get('channel') === target.slug);
      await page.waitForFunction(slug =>
        document.querySelector(`.chapter-anchor`) && new URLSearchParams(location.search).get('channel') === slug, target.slug);
      await page.waitForTimeout(900);
      await waitSettled(page);
      const boxAfterTune = await page.locator('#play-monitor .crt-frame').boundingBox();
      await page.reload();
      await page.waitForTimeout(900);
      await waitSettled(page);
      const boxAfterReload = await page.locator('#play-monitor .crt-frame').boundingBox();
      assert(boxAfterTune && boxAfterReload, `Missing CRT frame at ${width}px`);
      assert(Math.abs(boxAfterTune.x - boxAfterReload.x) <= 2,
        `CRT x mismatch at ${width}px: tune=${boxAfterTune.x} reload=${boxAfterReload.x}`);
      assert(Math.abs(boxAfterTune.y - boxAfterReload.y) <= 2,
        `CRT y mismatch at ${width}px: tune=${boxAfterTune.y} reload=${boxAfterReload.y}`);
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
  console.log('Passed Playground channels, /playground/ guide & Tune in stability');
}

async function checkBrowserTabs(browser) {
  const { page, errors } = await openPage(browser, { width: 390, height: 844, reducedMotion: 'reduce' });
  const icon = page.locator('head link[rel="icon"]');
  async function expectIcon(fragment) {
    await page.waitForFunction(text => {
      const link = document.head.querySelector('link[rel="icon"]');
      return link && decodeURIComponent(link.href).includes(text);
    }, fragment);
    assert.equal(await icon.count(), 1, 'Navigation left duplicate favicons');
    return icon.getAttribute('href');
  }
  try {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(origin + '/');
    await page.waitForFunction(() => !!window.piko);
    const base = await expectIcon('.svg');
    await page.emulateMedia({ colorScheme: 'dark' });
    const dark = await expectIcon('<ellipse');
    assert.match(decodeURIComponent(dark), /#f4efe6/);
    assert.match(decodeURIComponent(dark), /#a3e635/);
    await page.locator('.hero__cta a[href="/cv/"]').click();
    await page.locator('.cv-document').waitFor();
    assert.equal(await page.title(), 'CV · Hafidz Ramadhan');
    assert.equal(await expectIcon('<ellipse'), dark);
    await page.goBack();
    await page.locator('.hero__idea:enabled').waitFor();
    await page.evaluate(() => window.piko.channel00());
    await page.locator('[data-terminal-log]').waitFor();
    assert.equal(await expectIcon('<ellipse'), dark);
    const input = page.locator('#channel-command');
    await input.scrollIntoViewIfNeeded();
    const terminal = await expectIcon('paint-order');
    assert.match(decodeURIComponent(terminal), /#a3e635/);
    await input.fill('sudo su');
    await input.press('Enter');
    await page.waitForFunction(before => document.querySelector('link[rel="icon"]').getAttribute('href') !== before, terminal);
    assert.equal(await page.title(), 'Hafidz Ramadhan · fidzpolio');
    await page.evaluate(() => window.piko.mood('reset'));
    await page.getByRole('button', { name: 'Exit terminal' }).click();
    assert.equal(await expectIcon('<ellipse'), dark);
    await page.evaluate(() => window.piko.pikoos());
    await page.locator('#piko-cmd').waitFor();
    await expectIcon('#fcd34d');
    assert.equal(await page.title(), 'PikoOS · fidzpolio');
    await page.goto(origin + '/missing-route/');
    assert.notEqual(await expectIcon('<ellipse'), dark);
    assert.equal(await page.title(), '404 · Wrong channel');
    await page.getByRole('link', { name: 'Back to home' }).click();
    await page.locator('.hero__idea:enabled').waitFor();
    await page.emulateMedia({ colorScheme: 'light' });
    assert.equal(await expectIcon('.svg'), base);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  console.log('Passed tab titles, adaptive Piko favicon, Channel 00, sudo, PikoOS and 404');
}

async function checkPikoReactions(browser) {
  const { page, errors } = await openPage(browser, { width: 1440, height: 900 });
  const mood = () => page.locator('body').getAttribute('data-piko');
  try {
    // The browser and test runner can have different local time zones.
    const time = await page.evaluate(() => new Date(2026, 0, 1, 1).getTime());
    await page.clock.install({ time });
    await page.goto(origin + '/#experience');
    await waitSettled(page);
    const mascot = page.locator('.experience [data-reactive]');
    const tip = mascot.locator('[data-tip]');
    await tip.waitFor();
    const box = await tip.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    if (await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)) {
      await mascot.locator('[data-dodge]').waitFor();
    } else {
      assert.equal(await mascot.locator('[data-dodge]').count(), 0);
    }
    await page.mouse.move(10, 10);
    await mascot.locator('[data-dodge]').waitFor({ state: 'detached' });
    await waitSettled(page);

    const icon = page.locator('head link[rel="icon"]');
    const resting = await icon.getAttribute('href');
    await page.clock.fastForward(8200);
    assert.equal(await mood(), 'yawn');
    await page.clock.fastForward(8100);
    assert.equal(await mood(), 'sleepy');
    const sleepy = await icon.getAttribute('href');
    assert.notEqual(sleepy, resting);
    await page.clock.fastForward(8100);
    assert.equal(await mood(), 'asleep');
    const asleep = await icon.getAttribute('href');
    assert.notEqual(asleep, sleepy);
    await page.keyboard.press('Shift');
    assert.equal(await mood(), 'wake');
    await page.clock.fastForward(900);
    assert.equal(await mood(), null);

    // Sample a fast scroll without relying on device-specific wheel acceleration.
    await page.evaluate(() => {
      for (let i = 0; i < 2; i++) {
        window.scrollBy({ top: 100, behavior: 'instant' });
        window.dispatchEvent(new Event('scroll'));
      }
    });
    assert.equal(await mood(), 'wide');
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.clock.fastForward(30000);
    assert.equal(await mood(), null);
    assert.equal(await icon.getAttribute('href'), asleep);
    assert.equal(await page.title(), 'Hafidz Ramadhan · fidzpolio');
    await page.evaluate(() => {
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    assert.equal(await mood(), 'wake');
    assert.notEqual(await icon.getAttribute('href'), asleep);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => !document.body.dataset.piko);
    await page.clock.fastForward(30000);
    assert.equal(await mood(), null);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  console.log('Passed Piko idle, night, wake, scroll, antenna and reduced motion');
}

async function checkRecruiterFlow(browser) {
  const { page, errors } = await openPage(browser, {
    width: 390, height: 844, reducedMotion: 'reduce',
    initScript: () => {
      Object.defineProperty(navigator, 'share', { configurable: true, value: async data => {
        if (window.__cancel) throw new DOMException('Cancelled', 'AbortError');
        window.__shared = data;
      } });
      Object.defineProperty(navigator, 'clipboard', { value: {
        writeText: async value => {
          if (window.__deny) throw new Error('denied');
          window.__copied = value;
        },
      } });
    },
  });
  try {
    await page.goto(origin + '/#main');
    await page.locator('.hero__cta a[href="/cv/"]').click();
    await page.locator('.cv-document h1').waitFor();
    assert.equal(await page.locator('.cv-tools a[download]').getAttribute('href'), cv);
    assert.equal(await page.locator('.cv-status .availability').textContent(), availability.label);
    assert.equal(await page.locator('.cv-document a[href^="mailto:"]').getAttribute('href'), 'mailto:' + email);
    await page.locator('.local-time time').waitFor();
    assert(await page.evaluate(() => {
      const now = new Date();
      const wib = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' });
      return [wib.format(now), wib.format(now.getTime() - 1000)].includes(document.querySelector('.local-time time').dateTime);
    }), 'Unexpected Indonesia time');

    const project = studies[0];
    const url = origin + '/work/' + project.slug + '/';
    await page.goto(url + '?archive=' + project.slug + '&year=2026#main');
    await waitSettled(page);
    const share = page.locator('.share-project');
    await share.click();
    await page.waitForFunction(() => window.__shared);
    assert.equal(await page.evaluate(() => window.__shared.url), url);
    await page.evaluate(() => { window.__cancel = true; });
    await share.click();
    assert.equal(await page.evaluate(() => window.__copied), undefined, 'Cancellation must leave the clipboard alone');
    await page.evaluate(() => { delete navigator.share; });
    await share.click();
    assert.equal(await page.evaluate(() => window.__copied), url);
    await page.evaluate(() => { window.__deny = true; });
    await share.click();
    assert.equal(await page.getByLabel('Copy this link').inputValue(), url);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  console.log('Passed CV, local time and project sharing checks');
}

async function checkContactFooter(browser) {
  const { page, errors } = await openPage(browser, {
    width: 1440,
    height: 900,
    initScript: () => {
      window.__copyShouldFail = false;
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async text => {
            if (window.__copyShouldFail) throw new Error('denied');
            window.__copiedText = text;
          },
        },
      });
    },
  });
  try {
    await page.goto(origin + '/#contact');
    await waitSettled(page);
    const button = page.locator('.email-row button');
    const feedback = page.locator('.copy-feedback');
    const smile = page.locator('.footer-links [data-smile]');
    await button.click();
    await page.waitForFunction(() => document.querySelector('.email-row button')?.textContent?.includes('Copied'));
    assert.equal(await page.evaluate(() => window.__copiedText), email);
    assert.match(await feedback.textContent(), /Email address copied/);
    assert.equal(await smile.evaluate(el => getComputedStyle(el).opacity), '1');

    await page.evaluate(() => { window.__copyShouldFail = true; });
    await page.waitForTimeout(2600);
    await button.click();
    await page.waitForFunction(() => document.querySelector('.copy-feedback')?.textContent?.includes('Copy the selected address manually'));
    assert.equal(await page.evaluate(() => window.getSelection()?.toString()), email);
    assert.equal(await smile.evaluate(el => getComputedStyle(el).opacity), '0');

    assert.equal(await page.locator('.footer-links a[download]').getAttribute('href'), '/Hafidz-Ramadhan-CV.pdf');
    const footer = page.getByRole('navigation', { name: 'Footer' });
    assert.equal(await footer.getByRole('link', { name: 'Back to top' }).getAttribute('href'), '#main');
    assert(await footer.locator('a').evaluateAll(links => links.every(link => link.getBoundingClientRect().height >= 44)));
    assert.equal(await page.locator('.footer-links a[href^="https://"]').count(), 2);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  console.log('Passed Contact email copy, manual fallback & footer links');
}

async function checkNotFoundTV(browser) {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const { page, errors } = await openPage(browser, {
      width: 1440,
      height: 900,
      reducedMotion,
      initScript: () => {
        window.__audioCount = 0;
        const Orig = window.AudioContext;
        window.AudioContext = class extends Orig {
          constructor(...args) {
            super(...args);
            window.__audioCount++;
          }
        };
      },
    });
    try {
      await page.goto(origin + '/missing-route/');
      await waitSettled(page);
      assert.equal(await page.evaluate(() => window.__audioCount), 0, '404 TV must stay silent on load');
      assert.match(await page.locator('h1').textContent(), /Wrong channel/);
      await assertNoOverflow(page, 1440, '/missing-route/');
      assert.match(await page.locator('[aria-live="polite"]').textContent(), /No signal/);

      const next = page.getByRole('button', { name: 'Next channel' });
      const prev = page.getByRole('button', { name: 'Previous channel' });
      const screen = page.locator('[aria-live="polite"]');
      await next.click();
      assert.match(await screen.textContent(), /CH 01/);
      assert.equal(await screen.locator('a').getAttribute('href'), '/#main');
      if (reducedMotion === 'reduce') {
        const anims = await screen.evaluate(el => el.getAnimations({ subtree: true }).length);
        assert.equal(anims, 0, 'Expected no running static animations under reduced motion');
      }
      await next.focus();
      await page.keyboard.press('ArrowRight');
      assert.match(await screen.textContent(), /CH 02/);
      assert.equal(await screen.locator('a').getAttribute('href'), '/#work');
      await page.keyboard.press('ArrowLeft');
      assert.match(await screen.textContent(), /CH 01/);
      await page.keyboard.press('ArrowLeft');
      assert.match(await screen.textContent(), /No signal/);
      await prev.click();
      assert.match(await screen.textContent(), /CH 06/);
      assert.equal(await screen.locator('a').getAttribute('href'), '/#contact');

      const mute = page.getByRole('button', { name: 'Mute TV' });
      await mute.click();
      assert.equal(await mute.getAttribute('aria-pressed'), 'true');
      await page.reload();
      await waitSettled(page);
      assert.equal(await mute.getAttribute('aria-pressed'), 'true');
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
  console.log('Passed 404 Wrong Channel TV checks');
}

async function assertExternalLinksNewTab(page, label) {
  const invalid = await page.evaluate(() => [...document.querySelectorAll('a[href]')].flatMap(link => {
    const href = link.getAttribute('href') || '';
    const external = /^(?:https?:\/\/|mailto:|tel:)/i.test(href);
    if (external) {
      const rel = (link.getAttribute('rel') || '').split(/\s+/);
      if (link.getAttribute('target') !== '_blank' || !rel.includes('noopener') || !rel.includes('noreferrer')) {
        return [`external missing target/rel: ${href}`];
      }
    } else if (link.getAttribute('target') === '_blank') {
      return [`internal unexpectedly opens new tab: ${href}`];
    }
    return [];
  }));
  assert.deepEqual(invalid, [], `Invalid link targets on ${label}`);
}

async function checkAxeAndOverflow(browser) {
  const routes = [...new Set([
    '/', '/cv/', '/work/', '/experience/', '/playground/',
    `/work/${studies[0].slug}/`,
    ...studies.filter(s => s.repo || s.demoUrl).map(s => `/work/${s.slug}/`),
    '/missing-route/',
  ])];
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const { page, errors } = await openPage(browser, { width, height, reducedMotion: 'reduce' });
    try {
      for (const route of routes) {
        await page.goto(origin + route);
        await waitSettled(page);
        await assertNoOverflow(page, width, route);
        await assertExternalLinksNewTab(page, `${route} (${width}px)`);
        await assertNoAxeViolations(page, `${route} (${width}px)`);
      }
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
  console.log('Passed axe-core WCAG 2A/2AA, external link targets & overflow checks across all primary routes');
}

async function checkNoJs(browser) {
  const { page, errors } = await openPage(browser, { width: 390, height: 844, javaScriptEnabled: false });
  try {
    for (const [route, heading, body] of [
      ['/', /Weird/, /Hafidz/],
      ['/cv/', /Hafidz Ramadhan/, /Technical skills/],
      ['/work/', /All projects/, new RegExp(studies[0].title)],
      ['/experience/', /Experience/, /CV/],
      ['/playground/', /All channels/, new RegExp(lineup[0].name)],
      ['/missing-route/', /Wrong channel/, /Back to home/],
    ]) {
      await page.goto(origin + route);
      await assertNoOverflow(page, 390, `${route} (no JS)`);
      assert.match(await page.locator('h1').textContent(), heading);
      assert.match(await page.locator('main').textContent(), body);
    }
    assert.equal(await page.getByRole('link', { name: 'Back to home' }).getAttribute('href'), '/');
    await page.goto(origin + '/');
    assert.equal(await page.locator('.hero__cta a[download]').getAttribute('href'), '/Hafidz-Ramadhan-CV.pdf');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  console.log('Passed no-JS checks across primary routes');
}

checkExport();
const engine = { chromium, firefox, webkit }[process.argv[2] || 'chromium'];
const browser = await engine.launch();
try {
  await checkChapterThresholds(browser);
  await checkRecruiterFlow(browser);
  await checkPlaygroundScroll(browser);
  await checkTerminalScroll(browser);
  await checkLedgerChat(browser);
  await checkMobileHeader(browser);
  await checkSelectedWorkInteractions(browser);
  await checkPortrait(browser);
  await checkPhotobomb(browser);
  await checkDiscoveryAndChannel00(browser, 'no-preference');
  await checkDiscoveryAndChannel00(browser, 'reduce');
  await checkAchievements(browser);
  await checkTerminalSessions(browser);
  await checkPikoOS(browser);
  await checkPikoConsole(browser);
  await checkPlaygroundAndGuide(browser);
  await checkBrowserTabs(browser);
  await checkPikoReactions(browser);
  await checkContactFooter(browser);
  await checkNotFoundTV(browser);
  await checkAxeAndOverflow(browser);
  await checkNoJs(browser);
} finally {
  await browser.close();
}
