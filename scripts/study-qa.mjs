// Run after npm run build. Serve files from out/ directly to Playwright.
import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { archivePages, archivePath, archivePageSize } from '../src/data/archive.ts';
import { loadPortfolio } from '../src/data/content.ts';

const { selected, studies, timeline, records } = loadPortfolio();

const origin = 'http://localhost:3000';
const root = resolve('out');
const output = '.shots/projects';
mkdirSync(output, { recursive: true });

async function checkArchive(page, javaScriptEnabled) {
  await page.goto(origin + '/work/?view=list');
  const layout = javaScriptEnabled ? 'list' : 'grid';
  await page.locator('.archive-results[data-layout=' + layout + ']').waitFor();
  const links = page.locator('.archive-project');
  for (const number of archivePages(studies.length)) {
    if (number > 1) {
      await page.locator('.archive-pages [rel=next]').click();
      await page.waitForURL(url => url.pathname === archivePath(number));
    }
    const start = (number - 1) * archivePageSize;
    const batch = studies.slice(start, start + archivePageSize);
    await page.locator('[data-layout=' + layout + '] #project-' + batch[0].slug).waitFor();
    assert.deepEqual(await links.evaluateAll(items => items.map(link => link.pathname)),
      batch.map(({ slug }) => '/work/' + slug + '/'));
  }
  assert.equal(await page.locator('.archive-tools').isVisible(), javaScriptEnabled);
  if (!javaScriptEnabled) return;

  const filter = page.getByRole('combobox', { name: 'Filter by category' });
  const yearFilter = page.getByRole('combobox', { name: 'Filter by year' });
  const menu = page.getByRole('listbox');
  const categories = [...new Set(studies.map(p => p.category))].sort();
  await filter.press('Enter');
  await menu.waitFor();
  assert.deepEqual(await menu.getByRole('option').allTextContents(), ['All categories', ...categories]);
  assert(await menu.getByRole('option').evaluateAll(rows => rows.every(row => row.offsetHeight >= 44)));
  await page.keyboard.press('End');
  assert.equal(await filter.getAttribute('aria-activedescendant'), await menu.getByRole('option').last().getAttribute('id'));
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
  assert(await filter.evaluate(el => el === document.activeElement));
  assert.equal(await filter.innerText(), 'All categories');
  await filter.press('ArrowDown');
  await page.keyboard.press('Tab');
  await menu.waitFor({ state: 'hidden' });
  assert(!new URL(page.url()).searchParams.has('category'));
  const years = [...new Set(studies.flatMap(p => p.year ? [String(p.year)] : []))].sort().reverse();
  assert.equal(await yearFilter.count(), years.length ? 1 : 0);
  if (years.length) {
    await yearFilter.click();
    assert.deepEqual(await menu.getByRole('option').allTextContents(), ['All years', ...years]);
    await page.keyboard.press('Escape');
  }
  const last = studies.at(-1);
  await links.last().click();
  await page.locator('.case').waitFor();
  await page.goBack();
  await page.locator('[data-layout=list]').waitFor();
  await page.waitForFunction(slug => {
    const rect = document.getElementById('project-' + slug)?.getBoundingClientRect();
    return rect && rect.top >= 0 && rect.top < innerHeight;
  }, last.slug);

  if (studies.length > archivePageSize) {
    await links.last().click();
    await page.locator('.case-next').click();
    await page.getByRole('link', { name: /Back to archive/ }).click();
    await page.locator('[data-layout=list] #project-' + last.slug).waitFor();
  }
  const project = studies.slice(0, archivePageSize).find(p => p.media.video) ?? studies[0];
  const choose = menu.getByRole('option', { name: project.category, exact: true });
  if (page.viewportSize().width <= 760) {
    await filter.tap();
    await choose.tap();
  } else {
    await filter.click();
    await choose.click();
  }
  await menu.waitFor({ state: 'hidden' });
  await page.waitForURL(url => url.pathname === '/work/' && url.searchParams.get('category') === project.category);
  const item = page.locator('#project-' + project.slug);
  assert.equal(await item.locator('.art[data-interactive=false]').count(), 1);
  assert.equal(await item.locator('button, video').count(), 0);
  await item.locator('a').press('Enter');
  await page.getByRole('link', { name: /Back to archive/ }).click();
  await page.locator('[data-layout=list]').waitFor();
  assert.equal(await filter.innerText(), project.category);
  assert.equal(await links.count(), Math.min(archivePageSize, studies.filter(p => p.category === project.category).length));
  await page.getByRole('button', { name: /Clear filters/ }).click();
  await page.getByRole('button', { name: 'Grid' }).click();
  await page.locator('[data-layout=grid]').waitFor();
  assert.equal(await links.count(), Math.min(archivePageSize, studies.length));

  const year = years.find(value => studies.filter(p => String(p.year) === value).length > archivePageSize);
  if (year) {
    const results = studies.filter(p => String(p.year) === year);
    await yearFilter.click();
    await menu.getByRole('option', { name: year, exact: true }).click();
    await page.waitForURL(url => url.searchParams.get('year') === year);
    await page.locator('.archive-pages [rel=next]').click();
    await page.waitForURL(url => url.pathname === archivePath(2) && url.searchParams.get('year') === year);
    const card = page.locator('#project-' + results[archivePageSize].slug);
    await card.locator('a').click();
    await page.getByRole('link', { name: /Back to archive/ }).click();
    await card.waitFor();
    assert.equal(await yearFilter.innerText(), year);
    await page.getByRole('button', { name: /Clear filters/ }).click();
    await page.waitForURL(url => url.pathname === '/work/' && !url.search);
    await page.locator('#project-' + studies[0].slug).waitFor();
  }
}

async function checkTimeline(page, javaScriptEnabled) {
  // The hovered arrow translates by 2px, so measure the layout at rest.
  await page.mouse.move(0, 0);
  await page.goto(origin + '/experience/');
  const rows = page.locator('.timeline-list li');
  assert.deepEqual(await rows.evaluateAll(items => items.map(item => item.id)),
    timeline.map(({ slug }) => 'entry-' + slug));
  assert.deepEqual(await rows.locator('time').allTextContents(),
    timeline.flatMap(({ year }) => year ? [String(year)] : []));
  assert.equal(await page.locator('.timeline-actions a[download]').count(), 1);
  assert(await rows.locator('.timeline-copy').evaluateAll(items =>
    items.every(item => item.clientWidth > 180 && item.scrollWidth <= item.clientWidth + 1)));
  for (const { slug, projects } of timeline) {
    for (const { project, contribution } of projects ?? []) {
      const href = `/work/${project}/?timeline=${slug}`;
      const link = page.locator(`#entry-${slug} a[href="${href}"]`);
      assert((await link.textContent()).includes(contribution));
      if (!javaScriptEnabled) continue;
      await link.press('Enter');
      await page.waitForURL(origin + href);
      await page.getByRole('link', { name: /Back to timeline/ }).click();
      await page.waitForURL(origin + '/experience/#entry-' + slug);
    }
  }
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

async function checkRoleProjects(page) {
  for (const { projects } of records) {
    if (!projects) continue;
    await page.goto(origin + '/#experience');
    for (const { project } of projects) {
      const href = `/work/${project}/?from=experience`;
      await page.locator(`.record-projects a[href="${href}"]`).click();
      await page.waitForURL(origin + href);
      await page.getByRole('link', { name: /Back to experience/ }).click();
      await page.waitForURL(origin + '/#experience');
    }
  }
}

async function checkDemos(page, width, javaScriptEnabled) {
  await page.goto(origin + '/#work');
  await page.evaluate(() => document.fonts.ready);
  if (!javaScriptEnabled) {
    assert.equal(await page.locator('.project-preview .art[inert]').count(), selected.length);
    assert.equal(await page.getByRole('link', { name: /Read case study for/ }).count(), selected.length);
    return;
  }
  const options = page.locator('.project-option');
  for (const [index, project] of selected.entries()) {
    const demo = page.locator('#project-' + project.slug + ' .art[data-interactive=true]');
    if (width > 760) {
      await options.nth(index).press('Enter');
      await page.locator('#project-' + project.slug + '[data-selected=true]').waitFor();
    }
    await demo.waitFor();
    const small = await demo.locator('button').evaluateAll(buttons => buttons
      .filter(button => button.offsetHeight < 44 || button.offsetWidth < 44)
      .map(button => button.getAttribute('aria-label') ?? button.textContent));
    assert.deepEqual(small, [], 'Small controls in ' + project.slug + ' at ' + width + 'px');
    if (project.preview === 'desktop') {
      const toggle = demo.locator('[aria-expanded]');
      await demo.getByRole('button', { name: 'Files' }).press('Escape');
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
      assert(await toggle.evaluate(button => document.activeElement === button));
      await toggle.press('Enter');
      await demo.getByRole('button', { name: 'Files' }).waitFor();
    }
  }

  // The last demo is selected on desktop and has its own stacked anchor on phones.
  const { slug } = selected.at(-1);
  const card = page.locator('#project-' + slug);
  await card.locator('.button').click();
  await page.waitForURL(origin + '/work/' + slug + '/');
  await page.getByRole('link', { name: /Back to work/ }).click();
  await page.waitForURL(origin + (width <= 760 ? '/#project-' + slug : '/#work'));
  await page.waitForFunction(slug => {
    const card = document.getElementById('project-' + slug);
    const rect = card?.querySelector('.art').getBoundingClientRect();
    return card?.dataset.selected === 'true' && rect && rect.top < innerHeight && rect.bottom > 0 &&
      rect.left >= 0 && rect.right <= innerWidth + 1;
  }, slug);

  if (studies.length > 1) {
    await card.locator('.button').click();
    const next = studies[(studies.findIndex(project => project.slug === slug) + 1) % studies.length];
    await page.locator('.case-next').click();
    await page.waitForURL(origin + '/work/' + next.slug + '/');
    assert.equal(await page.locator('.case h1').textContent(), next.title);
  }
}

async function checkApproval(page, width) {
  const workflow = selected.find(project => project.preview === 'workflow');
  if (!workflow) return;
  await page.goto(origin + '/#project-' + workflow.slug);
  const preview = page.locator('#project-' + workflow.slug);
  await page.evaluate(() => document.fonts.ready);
  if (width <= 760) await preview.locator('.art').evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const approve = preview.getByRole('button', { name: 'Approve document' });
  const ink = preview.locator('svg path[pathLength="1"]');
  await approve.click();
  await ink.first().waitFor();
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const count = await ink.evaluateAll(paths => paths.flatMap(path => path.getAnimations()).length);
  assert.equal(count, reduced ? 0 : 2);
  await ink.evaluateAll(paths => Promise.all(paths.flatMap(path => path.getAnimations().map(anim => anim.finished))));
  for (const [zoom, control] of [[100], [115, 'in'], [100, 'out'], [85, 'out']]) {
    if (control) await preview.getByRole('button', { name: 'Zoom ' + control + ' preview' }).click();
    await preview.getByText(zoom + '%', { exact: true }).waitFor();
    await preview.evaluate(node => Promise.all(node.getAnimations({ subtree: true })
      .filter(anim => anim instanceof CSSTransition).map(anim => anim.finished)));
    assert(await ink.evaluateAll(paths => paths.length === 2 && paths.every(path => {
      const box = path.getBoundingClientRect();
      if (!box.width || !box.height || parseFloat(getComputedStyle(path).strokeDashoffset)) return false;
      for (let node = path.parentElement; node; node = node.parentElement) {
        if (getComputedStyle(node).overflow !== 'hidden') continue;
        const rect = node.getBoundingClientRect();
        if (box.left < rect.left || box.top < rect.top || box.right > rect.right || box.bottom > rect.bottom) return false;
      }
      return true;
    })), 'Signature clipped at ' + width + 'px, ' + zoom + '%');
    await preview.locator('.art').screenshot({ path: output + '/' + width + '-approval-' + zoom + '.png' });
  }
  const reset = preview.getByRole('button', { name: 'Reset demo' });
  await reset.click();
  assert.equal(await ink.count(), 0);
  await approve.click();
  await reset.click();
  assert.equal(await ink.count(), 0);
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

  if (javaScriptEnabled) await checkApproval(page, width);
  await checkDemos(page, width, javaScriptEnabled);
  await checkArchive(page, javaScriptEnabled);
  await checkTimeline(page, javaScriptEnabled);
  if (javaScriptEnabled) await checkRoleProjects(page);
  for (const [index, { slug, title, media, demoUrl, repo, highlights }] of studies.entries()) {
    console.log('Checking', width, slug);
    await page.goto(origin + '/work/' + slug + '/');
    if (javaScriptEnabled) await page.evaluate(() => document.fonts.ready);
    const figure = page.locator('.case figure');
    assert.deepEqual(await page.locator('.case-highlights dd').allTextContents(),
      highlights ? [highlights.contribution, highlights.outcome] : []);
    assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'), title + ' · Hafidz Ramadhan');
    assert.equal(await page.locator('.share-project').isVisible(), javaScriptEnabled);
    if (studies.length > 1) {
      // Suspense can replace the link during hydration. Check the wrapper and link together.
      const next = page.locator('[data-reveal] > .case-next:not([data-reveal])');
      assert.equal(await next.getAttribute('href'), '/work/' + studies[(index + 1) % studies.length].slug + '/');
    }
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
