import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { unzipSync } from 'fflate';

// Set PUBLIC_APP_STORE_URL to the value the site was built with; it selects beta or App Store expectations.
const storeUrl = process.env.PUBLIC_APP_STORE_URL;
const testflight = 'https://testflight.apple.com/join/PmRqmMvb';

await mkdir('.qa', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'], reducedMotion: 'reduce' });
const page = await context.newPage();
const errors = [];
const captures = [];
const interactions = [];
page.on('pageerror', error => errors.push(error.message));
try {
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/', '/hosting/', '/privacy/', '/support/', '/press/', '/404.html']) {
      await page.goto(`http://localhost:4322${route}`);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map(async image => {
          image.loading = 'eager';
          await image.decode();
        }));
      });
      const structure = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > innerWidth,
        h1: document.querySelectorAll('h1').length,
        missingImages: [...document.images].filter(image => image.naturalWidth === 0).length,
      }));
      const accessibility = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      const slug = route === '/' ? 'home' : route.replaceAll('/', '').replace('.html', '');
      await page.screenshot({ path: `.qa/${slug}-${width}.png`, fullPage: true });
      captures.push({ route, width, ...structure, violations: accessibility.violations.map(({ id, impact, nodes }) => ({ id, impact, nodes: nodes.map(node => node.target) })) });
    }
  }
  await page.goto('http://localhost:4322/');
  if (storeUrl) {
    assert.equal(await page.getByRole('link', { name: 'Get the app' }).getAttribute('href'), storeUrl);
    // Apple's badge: once per page, linked to the store, at least 40px tall, undistorted, a quarter of its height clear.
    const badge = page.getByRole('link', { name: 'Download on the App Store' });
    assert.equal(await badge.count(), 1);
    assert.equal(await badge.getAttribute('href'), storeUrl);
    const art = await badge.locator('img').evaluate(image => {
      const box = image.getBoundingClientRect();
      const style = getComputedStyle(image);
      const others = [...image.closest('.get-inner').querySelectorAll('h2, p, img, a:not(.store-badge)')].filter(element => element !== image).map(element => element.getBoundingClientRect());
      const clear = Math.min(...others.map(other => Math.max(other.left - box.right, box.left - other.right, other.top - box.bottom, box.top - other.bottom)));
      return { height: box.height, ratio: box.width / box.height, natural: image.naturalWidth / image.naturalHeight, clear, altered: style.transform !== 'none' || style.filter !== 'none' || style.opacity !== '1' };
    });
    assert.ok(art.height >= 40);
    assert.ok(Math.abs(art.ratio - art.natural) < 0.02);
    assert.ok(art.clear >= art.height / 4);
    assert.equal(art.altered, false);
    assert.equal(await page.getByText('the Apple logo').count(), 1);
    assert.equal(await page.getByRole('link', { name: 'Join the TestFlight beta.' }).getAttribute('href'), testflight);
    assert.equal(await page.getByText(/public beta|rough edges|Join the beta/).count(), 0);
  } else {
    await page.getByRole('link', { name: 'Join the beta', exact: true }).click();
    assert.equal(new URL(page.url()).hash, '#get-flckd');
    assert.equal(await page.getByRole('link', { name: 'Join the beta on TestFlight' }).getAttribute('href'), testflight);
    assert.equal(await page.getByText('App Store').count(), 0);
    assert.equal(await page.locator('img[src*="app-store-badge"]').count(), 0);
  }
  for (const summary of await page.locator('.faq-list summary').all()) {
    await summary.click();
    assert.equal(await summary.evaluate(element => element.parentElement.open), true);
  }
  await page.locator('.faq-list').screenshot({ path: '.qa/faq-open.png' });
  interactions.push(`${storeUrl ? 'App Store' : 'Beta'} CTAs and all FAQ disclosures work.`);

  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Self-hosting' }).click();
  await page.getByText('View the Compose file', { exact: true }).click();
  await page.getByRole('button', { name: 'Copy compose.yml' }).click();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /127\.0\.0\.1:8642:8642/);
  await page.getByRole('button', { name: 'Copy Start the server' }).click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'docker compose up -d');
  const composeDownload = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download Compose file' }).click();
  assert.equal((await composeDownload).suggestedFilename(), 'compose.yml');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  interactions.push('Hosting navigation, Compose disclosure, code copy and Compose download work.');

  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Press kit', exact: true }).click();
  await page.getByRole('button', { name: 'Copy Short description' }).click();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^You’re Flocked/);
  const zipDownload = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download press kit', exact: true }).click();
  assert.equal((await zipDownload).suggestedFilename(), 'flckd-press-kit.zip');
  for (const file of ['flckd-app-icon.png', 'flckd-camera-map.png', 'flckd-routing.png', 'flckd-alerts.png', 'flckd-fact-sheet.txt']) {
    const response = await context.request.get(`http://localhost:4322/press/${file}`);
    assert.equal(response.status(), 200);
    assert.ok((await response.body()).length > 100);
  }
  const factSheet = await (await context.request.get('http://localhost:4322/press/flckd-fact-sheet.txt')).text();
  const zipped = unzipSync(new Uint8Array(await (await context.request.get('http://localhost:4322/press/flckd-press-kit.zip')).body()))['flckd-fact-sheet.txt'];
  assert.ok(zipped);
  assert.equal(new TextDecoder().decode(zipped), factSheet);
  assert.equal(factSheet.includes(`App Store: ${storeUrl}`), Boolean(storeUrl));
  assert.equal(factSheet.includes('public beta'), !storeUrl);
  assert.equal(await page.getByText(/public beta/).count(), storeUrl ? 0 : 1);
  await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new DOMException('Denied', 'NotAllowedError'); }; });
  await page.getByRole('button', { name: 'Copy Short description' }).click();
  await page.getByRole('status').filter({ hasText: 'Clipboard unavailable' }).waitFor();
  interactions.push('Press text copy, ZIP and individual downloads work; the fact sheet matches the mode and the ZIP; clipboard denial shows recovery text.');

  await page.goto('http://localhost:4322/');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Skip to content');
  await page.keyboard.press('Enter');
  assert.equal(new URL(page.url()).hash, '#main');
  interactions.push('Keyboard skip link works.');
  const noJs = await browser.newContext({ javaScriptEnabled: false });
  const plainPage = await noJs.newPage();
  await plainPage.goto('http://localhost:4322/press/');
  assert.equal(await plainPage.getByRole('link', { name: 'Download press kit', exact: true }).count(), 1);
  assert.equal(await plainPage.getByRole('button', { name: 'Copy Short description' }).isVisible(), false);
  interactions.push('No-JavaScript press content and downloads remain accessible.');
  await noJs.close();
  await writeFile('.qa/verification.json', JSON.stringify({ captures, interactions, errors }, null, 2));
  console.log(JSON.stringify({ captures, interactions, errors }, null, 2));
  assert.ok(captures.every(capture => !capture.overflow && capture.h1 === 1 && capture.missingImages === 0 && capture.violations.length === 0));
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}
