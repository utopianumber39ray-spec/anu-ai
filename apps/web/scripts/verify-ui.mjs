import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { createApp } from '../../server/dist/index.js';

const root = resolve('apps/server/data/ui-tests', randomUUID());
const shots = resolve('apps/web/test-results');
mkdirSync(shots, { recursive: true });
const { app } = await createApp({ dbPath: resolve(root, 'db.sqlite'), workspaceRoot: resolve(root, 'work'), webRoot: resolve('apps/web/dist'), sandboxMode: 'process', env: {} });
let browser;
const errors = [];

async function layout(page, name) {
  await page.waitForTimeout(250);
  const size = await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth }));
  assert.ok(size.page <= size.viewport + 1, `${name} has horizontal overflow: ${size.page} > ${size.viewport}`);
  const composer = page.getByRole('textbox', { name: /^Message / });
  assert.ok(await composer.isVisible(), `${name} composer is not visible`);
  const box = await composer.boundingBox();
  await page.screenshot({ path: resolve(shots, `${name}.png`), fullPage: true });
  assert.ok(box && box.x >= 0 && box.x + box.width <= size.viewport + 1, `${name} composer is outside the viewport: ${JSON.stringify({ box, size })}`);
}

try {
  await app.listen({ host: '127.0.0.1', port: 0 });
  const base = `http://127.0.0.1:${app.server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN ?? '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
  const page = await context.newPage();
  page.on('console', message => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
  page.on('pageerror', error => errors.push(`page: ${error.message}`));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('ui@example.com');
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('UI User');
  await page.getByRole('button', { name: 'Continue with email' }).click();
  const composer = page.getByRole('textbox', { name: 'Message ANU', exact: true });
  await composer.waitFor({ state: 'visible', timeout: 15000 });
  await composer.fill('احسب (8 + 4) * 2');
  await composer.press('Enter');
  await page.getByText('الناتج', { exact: false }).waitFor({ state: 'visible', timeout: 20000 });
  assert.ok(await page.getByText('24', { exact: false }).count());

  const newBotButton = page.getByRole('button', { name: 'New Bot', exact: true });
  await newBotButton.focus();
  await newBotButton.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Create New Bot' });
  await dialog.waitFor({ state: 'visible' });
  const shapeChoices = dialog.getByRole('radiogroup', { name: 'Character shape' }).getByRole('radio');
  assert.equal(await shapeChoices.count(), 12);
  for (let index = 0; index < 12; index++) {
    const face = shapeChoices.nth(index).locator('[data-avatar-part="body-with-eyes"]');
    const eyes = await face.getAttribute('data-avatar-eyes');
    assert.equal(await face.getAttribute('fill-rule'), 'evenodd');
    assert.equal((eyes.match(/M/g) ?? []).length, 2, 'Each avatar must have two eye holes');
    assert.ok((await face.getAttribute('d')).endsWith(eyes), 'Eyes must be cut out of the colored body');
    assert.equal(await shapeChoices.nth(index).locator('path[fill="#FFFFFF"]:not([stroke])').count(), 1, 'Eye holes must reveal the white underlay');
  }
  assert.ok(await page.evaluate(() => !!document.querySelector('[role="dialog"]')?.contains(document.activeElement)), 'Dialog does not contain keyboard focus');
  await page.screenshot({ path: resolve(shots, 'geometry-picker.png'), fullPage: true });
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await newBotButton.focus();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'New Bot');
  await newBotButton.click();
  await page.getByRole('textbox', { name: 'Bot name' }).fill('Geometry Bot');
  await page.getByRole('radio', { name: 'diamond', exact: true }).click();
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.getByRole('textbox', { name: 'Message Geometry Bot', exact: true }).waitFor({ state: 'visible' });

  await layout(page, 'desktop');
  await page.locator('.account__btn').click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await page.getByRole('dialog', { name: 'Settings', exact: true }).waitFor({ state: 'visible' });
  await page.getByRole('radio', { name: 'Dark', exact: true }).click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  await page.screenshot({ path: resolve(shots, 'desktop-dark.png'), fullPage: true });
  await page.getByRole('button', { name: 'Close settings' }).click();

  await page.setViewportSize({ width: 768, height: 1024 });
  await layout(page, 'tablet');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Back to Bots', exact: true }).click();
  assert.equal(await page.getByRole('textbox', { name: /^Message / }).count(), 0, 'Phone home must not show a compressed chat rail');
  assert.equal(await page.locator('.sidebar').evaluate(el => el.getBoundingClientRect().width), 390);
  assert.equal(await page.locator('.traffic-lights').count(), 0);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('dialog', { name: 'Search', exact: true }).waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'New Bot', exact: true }).click();
  const mobileCreate = page.getByRole('dialog', { name: 'Create New Bot' });
  await mobileCreate.waitFor({ state: 'visible' });
  const createBox = await mobileCreate.boundingBox();
  assert.ok(createBox && createBox.x >= 0 && createBox.x + createBox.width <= 390, 'Phone New Bot dialog is outside the viewport');
  await page.screenshot({ path: resolve(shots, 'phone-create.png'), fullPage: true });
  await mobileCreate.getByRole('button', { name: 'Close', exact: true }).click();
  await page.screenshot({ path: resolve(shots, 'phone-home.png'), fullPage: true });
  await page.locator('.bot-row').filter({ hasText: 'Geometry Bot' }).click();
  await layout(page, 'phone');
  const chatBox = await page.locator('.chat').boundingBox();
  assert.equal(chatBox?.width, 390, 'Phone chat must fill the viewport without a bot rail');
  await page.getByRole('button', { name: 'Back to Bots', exact: true }).click();
  await page.locator('.bot-row').filter({ hasText: 'Geometry Bot' }).click();
  const mobileComposer = page.getByRole('textbox', { name: 'Message Geometry Bot', exact: true });
  await mobileComposer.fill('احسب 2 * 3');
  await mobileComposer.press('Enter');
  await page.locator('.chat').getByText('الناتج', { exact: false }).first().waitFor({ state: 'visible', timeout: 20000 });
  await page.getByRole('button', { name: 'Show details' }).click();
  await page.waitForTimeout(250);
  const mobileDetails = page.getByRole('complementary', { name: 'Conversation details' });
  const detailsBox = await mobileDetails.boundingBox();
  assert.ok(detailsBox && detailsBox.x >= 0 && detailsBox.x + detailsBox.width <= 390, 'Phone details panel is outside the viewport');
  await page.screenshot({ path: resolve(shots, 'phone-details.png'), fullPage: true });
  await page.getByRole('button', { name: 'Close details' }).click();
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('.bot-row').filter({ hasText: 'Geometry Bot' }).waitFor({ state: 'visible', timeout: 15000 });
  assert.equal(await page.getByRole('textbox', { name: /^Message / }).count(), 0, 'Phone reload must return to the Bots home');
  await page.locator('.bot-row').filter({ hasText: 'Geometry Bot' }).click();
  await page.getByRole('textbox', { name: /^Message / }).waitFor({ state: 'visible', timeout: 15000 });
  assert.equal(await page.getByRole('button', { name: 'Continue with email' }).count(), 0);
  assert.deepEqual(errors, [], errors.join('\n'));
  console.log('ANU_UI_VERIFIED');
} finally {
  await browser?.close();
  await app.close();
  rmSync(root, { recursive: true, force: true });
}
