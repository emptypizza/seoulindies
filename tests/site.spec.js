const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');

const feature = '2026/12/19/ai-game-engine-news.html';
const older = '2026/12/12/ai-game-engine-news.html';
const guide = '2026/07/22/member-recruit.html';

test.beforeEach(async ({ page }) => {
  page.on('pageerror', error => { throw error; });
});

test('navigation, responsive art and membership routes', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('h1')).toContainText('에이전트와 같이.');
  await expect(page.locator('.hero-facts')).toContainText('홍대입구역');
  await expect(page.locator('.hero-actions .button--primary')).toHaveAttribute('href', /^https:\/\/discord\.gg\/.+/);
  await expect(page.locator('.hero-join a').nth(1)).toHaveAttribute('href', /^https:\/\/discord\.com\/channels\/\d+/);
  await expect(page.locator('.button--kakao').first()).toHaveAttribute('href', /^https:\/\/open\.kakao\.com\//);
  for (const width of [320, 390, 600, 768, 1024, 1041, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const layout = await page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await document.fonts.ready;
      await document.querySelector('.home-hero img').decode();
      const header = document.querySelector('.site-header__inner');
      const art = document.querySelector('.home-hero__art');
      return [
        document.documentElement.scrollWidth <= innerWidth,
        header.scrollWidth <= header.clientWidth + 1,
        art.getBoundingClientRect().top <= document.querySelector('.home-hero').getBoundingClientRect().top + 1,
        document.querySelector('.home-hero img').naturalWidth > 0,
        [...document.fonts].some(font => font.family.includes('Seoul Study Sans') && font.status === 'loaded')
      ];
    });
    expect(layout, 'layout at ' + width).toEqual([true, true, true, true, true]);
  }
  await page.locator('.desktop-nav a[href$="#spirit"]').click();
  await expect(page.locator('.desktop-nav [aria-current]')).toHaveText('스터디 안내');
  await page.setViewportSize({ width: 390, height: 820 });
  const menu = page.locator('.mobile-nav');
  await menu.locator('summary').click();
  await page.keyboard.press('Escape');
  await expect(menu).not.toHaveAttribute('open');
  await expect(menu.locator('summary')).toBeFocused();
  await menu.locator('summary').click();
  await menu.locator('a[href$="#news"]').click();
  await expect(page).toHaveURL(/#news$/);
  await expect(menu).not.toHaveAttribute('open');
  await menu.locator('summary').click();
  await menu.getByText('세미나').click();
  await expect(page.locator('h1')).toHaveText('세미나');
  await expect(page.locator('.post-content')).toHaveText('');
  await page.locator('.nav-search').click();
  await expect(page.locator('#news-search')).toBeFocused();
});

test('recent and archived posts share filters, keyword links and reload state', async ({ page }) => {
  await page.goto('./#news');
  const archive = page.locator('.news-archive');
  const rows = archive.locator('.archive-row:visible');
  const total = await archive.locator('li').count();
  const featured = page.locator('.post-card');
  await expect(featured).toHaveCount(3);
  await archive.locator('summary').click();
  await expect(rows).toHaveCount(total - 3);
  await page.locator('[data-filter="news"]').click();
  await expect(featured.first()).toBeHidden();
  await expect(rows).toHaveCount(await page.locator('#trial-select optgroup').count());
  await expect(archive).toContainText('소식 8선');
  await expect(archive).toContainText('소식 11선');
  const input = page.locator('#news-search');
  await input.fill('점프입력  재생');
  await expect(rows).toHaveCount(1);
  await expect(page.locator('.story-results a')).toHaveAttribute('href', /#engine-tools$/);
  await page.locator('.nav-search').click();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('점프입력  재생');
  await input.blur();
  await page.keyboard.press('Meta+k');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('점프입력  재생');
  await page.reload();
  await expect(rows).toHaveCount(1);
  await expect(page.locator('[data-filter="news"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.story-results a').click();
  await expect(page).toHaveURL(/#engine-tools$/);
  await expect(page.locator('#engine-tools')).toBeInViewport();
  await page.goBack();
  await input.fill('검색결과없음 🚀');
  await expect(page.locator('[data-result-count]')).toContainText('없습니다');
  await page.locator('[data-filter-reset]').click();
  await expect(featured.first()).toBeVisible();
  await expect(input).toBeFocused();
  await page.locator('[data-filter="event"]').click();
  await expect(rows.filter({ hasText: '참여 안내' })).toHaveCount(1);
  await page.locator('[data-filter="essay"]').click();
  await input.fill('워크 플로');
  await expect(rows.first()).toBeVisible();
  await input.fill('섯지의모험');
  await expect(rows).toHaveCount(1);
  await page.locator('[data-filter-reset]').click();
  await page.keyboard.press('Control+k');
  await expect(input).toBeFocused();
});

test('picker cycles through every experiment and copies the selected task', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async text => { window.copiedText = text; } }
  }));
  await page.goto('./#experiments');
  const select = page.locator('#trial-select');
  const trials = await select.locator('option').evaluateAll(options => options.map(o =>
    ({ url: o.value, title: o.textContent, action: o.dataset.action })));
  expect(trials.length).toBeGreaterThanOrEqual(19);
  expect(new Set(trials.map(t => t.url)).size).toBe(trials.length);
  await expect(page.locator('.trial-jump')).toHaveText(`특집 실험 ${trials.length}개`);
  for (const trial of trials) {
    await expect(page.locator('[data-trial-title]')).toHaveText(trial.title);
    await expect(page.locator('[data-trial-source]')).toHaveAttribute('href', trial.url);
    await expect(page.locator('[data-trial-action]')).toHaveText(trial.action);
    await page.locator('[data-trial-next]').click();
  }
  await expect(select).toHaveValue(trials[0].url);
  const chosen = trials.find(trial => trial.url.endsWith('#trails'));
  await select.selectOption(chosen.url);
  await page.locator('[data-trial-copy]').click();
  expect(await page.evaluate(() => window.copiedText)).toContain(chosen.action);
  expect(await page.evaluate(() => window.copiedText)).toContain(chosen.url);
  await page.locator('[data-trial-source]').click();
  await expect(page.locator('#trails .experiment h3')).toHaveText(chosen.title);
  await page.locator('#trails .section-link-btn').click();
  expect(await page.evaluate(() => window.copiedText)).toBe(page.url());
});

test('small phones show the whole selected experiment, image and usable filters', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('./#ai-lab');
  await page.locator('.trial-jump').click();
  await expect(page.locator('#experiments')).toBeInViewport();
  const select = page.locator('#trial-select');
  await expect(select).toBeVisible();
  const options = await select.locator('option').evaluateAll(all => all.map(o => ({
    value: o.value, title: o.textContent, image: o.dataset.image, avif: o.dataset.avif,
  })));
  for (const option of options) {
    await select.selectOption(option.value);
    const visible = await page.locator('[data-trial-title]').evaluate(el =>
      el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight);
    expect(visible, option.title).toBe(true);
    const img = page.locator('.trial-visual img');
    await expect.poll(() => img.evaluate((el, paths) =>
      el.complete && el.naturalWidth > 0 && paths.includes(new URL(el.currentSrc).pathname),
      [option.avif, option.image]), { message: option.title }).toBe(true);
    await img.evaluate(el => el.decode());
    await expect(page.locator('.trial-visual')).not.toHaveAttribute('aria-busy');
  }
  const rows = await page.locator('.archive-chip').evaluateAll(chips =>
    chips.map(el => Math.round(el.getBoundingClientRect().top)));
  expect(rows[0]).toBe(rows[1]);
  expect(rows[2]).toBe(rows[3]);
  expect(rows[0]).toBeLessThan(rows[2]);
  await page.goto(feature);
  const date = await page.locator('.post-meta').boundingBox();
  const share = await page.locator('.share-copy-btn').boundingBox();
  expect(Math.abs(date.y + date.height / 2 - share.y - share.height / 2)).toBeLessThan(2);
});

test('a delayed AVIF can fail without losing the chosen experiment or its JPEG', async ({ page }) => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/skydive.avif', async route => {
    await gate;
    await route.abort();
  });
  await page.goto('./#experiments');
  const picture = page.locator('.trial-visual');
  const image = picture.locator('img');
  await image.evaluate(img => img.decode());
  const target = await page.locator('#trial-select option[value$="#skydive"]').evaluate(option => ({
    url: option.value, action: option.dataset.action, jpg: option.dataset.image,
  }));
  try {
    const pending = page.waitForRequest('**/skydive.avif', { timeout: 8000 });
    await page.locator('#trial-select').selectOption(target.url);
    await pending;
    await expect(picture).toHaveAttribute('aria-busy', 'true');
    await expect(page.locator('[data-trial-action]')).toHaveText(target.action);
    await expect(page.locator('[data-trial-source]')).toHaveAttribute('href', target.url);
  } finally {
    release();
  }
  await expect(picture).not.toHaveAttribute('aria-busy');
  await image.evaluate(img => img.decode());
  expect(await image.evaluate(img => new URL(img.currentSrc).pathname)).toBe(target.jpg);
  await page.locator('[data-trial-next]').click();
  await expect(picture).not.toHaveAttribute('aria-busy');
  await image.evaluate(img => img.decode());
  expect(await image.evaluate(img => new URL(img.currentSrc).pathname)).toMatch(/beaverrocks\.avif$/);
});

test('copy denial gives a keyboard-accessible manual fallback', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async () => { throw new Error('Denied'); } }
  }));
  await page.goto(guide);
  await page.locator('[data-copy-url]').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('textarea')).toHaveValue(page.url());
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.goto('2026/10/10/plan-vs-goal-hackathon.html');
  await page.locator('.code-copy-btn').first().click();
  await expect(dialog.locator('textarea')).toHaveValue(await page.locator('pre code').first().textContent());
});

test('links and issue contents remain usable without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('./');
  await expect(page.locator('.nav-search')).toBeHidden();
  await expect(page.locator('[data-archive-toolbar]')).toBeHidden();
  await expect(page.locator('[data-trial-title]')).toBeVisible();
  await expect(page.locator('#trial-select')).toBeHidden();
  await page.locator('.news-archive summary').click();
  await expect(page.locator('.archive-row:visible')).toHaveCount(await page.locator('.archive-row').count() - 3);
  await page.goto(feature);
  await expect(page.locator('[data-copy-url]')).toBeHidden();
  await page.locator('.issue-toc a').first().click();
  await expect(page.locator('.issue-story').first()).toBeInViewport();
  await context.close();
});

test('every page renders assets, structured data, fragments and readable mobile content', async ({ page, baseURL, browserName }) => {
  test.setTimeout(150000);
  const homeResponse = await page.goto('./');
  const posts = await page.locator('.archive-row').evaluateAll(links => links.map(a => a.href));
  const allPages = [baseURL, ...posts, new URL('study/', baseURL).href, new URL('404.html', baseURL).href];
  expect(new Set(posts).size).toBeGreaterThanOrEqual(12);
  const ids = new Map();
  const targets = new Set();
  for (const url of allPages) {
    const response = url === baseURL ? homeResponse : await page.goto(url);
    expect(response.ok(), url).toBeTruthy();
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('meta[name="description"]')).not.toHaveAttribute('content', '');
    const resources = await page.evaluate(async () => {
      const images = [...document.images];
      images.forEach(img => { img.loading = 'eager'; });
      const broken = [];
      await Promise.all(images.map(async img => {
        try { await img.decode(); } catch { broken.push(img.currentSrc || img.src); }
      }));
      const graph = document.querySelector('script[type="application/ld+json"]');
      return {
        broken,
        ids: [...document.querySelectorAll('[id]')].map(el => el.id),
        links: [...document.links].map(el => el.href).filter(link => link.startsWith(location.origin + '/')),
        schema: graph ? JSON.parse(graph.textContent)['@graph'].map(node => node['@type']) : [],
        canonical: new URL(document.querySelector('link[rel="canonical"]').href).pathname,
        image: document.querySelector('meta[property="og:image"]').content,
      };
    });
    const path = new URL(url).pathname;
    ids.set(path, new Set(resources.ids));
    expect(resources.broken, url).toEqual([]);
    expect(resources.ids.length, url).toBe(ids.get(path).size);
    expect(resources.canonical, url).toBe(path);
    expect(resources.image).toContain('/seoulindies/images/');
    for (const link of resources.links) targets.add(link);
    if (posts.includes(url)) expect(resources.schema).toEqual(['BlogPosting', 'BreadcrumbList']);
    if (url === baseURL) expect(resources.schema).toEqual(['Organization', 'WebSite']);
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(width);
      if (browserName !== 'chromium') continue;
      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(result.violations.map(v => [v.id, v.nodes.map(n => n.target)]), url + ' at ' + width).toEqual([]);
    }
  }
  for (const address of targets) {
    const { pathname, hash } = new URL(address);
    if (/\.(png|jpg|webp|xml)$/.test(pathname)) continue;
    expect(ids.has(pathname), address).toBe(true);
    if (hash) expect(ids.get(pathname).has(decodeURIComponent(hash.slice(1))), address).toBe(true);
  }
});

test('feed, sitemap, web app manifest and feature anchors stay consistent', async ({ page, baseURL }) => {
  await page.goto('./');
  const info = await page.evaluate(async () => {
    const parseXml = async url => new DOMParser().parseFromString(await (await fetch(url)).text(), 'application/xml');
    const feed = await parseXml('feed.xml');
    const sitemap = await parseXml('sitemap.xml');
    const articles = [...document.querySelectorAll('.archive-row')].map(a => a.pathname);
    const manifest = await (await fetch('manifest.webmanifest')).json();
    const missingAbsoluteUrls = [...feed.querySelectorAll('item description')].filter(d =>
      /(?:href|src|srcset)="[\/#]/.test(d.textContent)).length;
    return {
      articles, manifest, missingAbsoluteUrls,
      items: [...feed.querySelectorAll('item link')].map(link => new URL(link.textContent).pathname),
      locations: [...sitemap.querySelectorAll('loc')].map(loc => new URL(loc.textContent).pathname),
      errors: [feed, sitemap].some(d => d.querySelector('parsererror')),
      trials: [...document.querySelectorAll('#trial-select option')].map(o => o.value),
    };
  });
  expect(info.errors).toBe(false);
  expect(info.missingAbsoluteUrls).toBe(0);
  expect(info.items).toEqual(info.articles.slice(0, 10));
  expect(info.locations).toEqual(expect.arrayContaining(info.articles));
  expect(info.locations.join(' ')).not.toMatch(/404\.html|scripts\/|grok-discord-bot|docs\//);
  expect(info.manifest.scope).toBe(new URL(baseURL).pathname);
  expect(info.manifest.start_url).toBe(info.manifest.scope);
  expect(info.manifest.icons.map(icon => icon.sizes)).toEqual(['192x192', '512x512']);
  for (const [issue, size] of [[feature, 8], [older, 11]]) {
    await page.goto(issue);
    const stories = page.locator('.issue-story');
    await expect(stories).toHaveCount(size);
    await expect(page.locator('.experiment')).toHaveCount(size);
    await expect(page.locator('.issue-toc a')).toHaveCount(size);
    const links = await page.locator('.issue-toc a').evaluateAll(items => items.map(a => a.pathname + a.hash));
    expect(info.trials).toEqual(expect.arrayContaining(links));
  }
});
