import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { createApp } from '../../server/dist/index.js';

const root = resolve('apps/server/data/computer-tests', randomUUID());
const shots = resolve('apps/web/test-results');
const screenshot = readFileSync(resolve('apps/web/fixtures/preview.png'));
mkdirSync(shots, { recursive: true });
const sockets = new Set();
let rfbConnections = 0;
let frameUpdates = 0;

function websocketFrame(payload, opcode = 2) {
  const data = Buffer.from(payload);
  const header = data.length < 126 ? Buffer.from([0x80 | opcode, data.length]) : data.length < 65536 ? Buffer.from([0x80 | opcode, 126, data.length >> 8, data.length & 255]) : Buffer.from([0x80 | opcode, 127, 0, 0, 0, 0, data.length >>> 24, (data.length >>> 16) & 255, (data.length >>> 8) & 255, data.length & 255]);
  return Buffer.concat([header, data]);
}

function serverInit() {
  const name = Buffer.from('ANU test desktop');
  const init = Buffer.alloc(24 + name.length);
  init.writeUInt16BE(640, 0);
  init.writeUInt16BE(360, 2);
  init.writeUInt8(32, 4);
  init.writeUInt8(24, 5);
  init.writeUInt8(0, 6);
  init.writeUInt8(1, 7);
  init.writeUInt16BE(255, 8);
  init.writeUInt16BE(255, 10);
  init.writeUInt16BE(255, 12);
  init.writeUInt8(16, 14);
  init.writeUInt8(8, 15);
  init.writeUInt8(0, 16);
  init.writeUInt32BE(name.length, 20);
  name.copy(init, 24);
  return init;
}

function framebuffer() {
  const pixels = Buffer.alloc(640 * 360 * 4);
  for (let y = 0; y < 360; y++) {
    for (let x = 0; x < 640; x++) {
      const offset = (y * 640 + x) * 4;
      pixels[offset] = Math.round(y * 255 / 359);
      pixels[offset + 1] = Math.round(x * 255 / 639);
      pixels[offset + 2] = 160;
      pixels[offset + 3] = 0;
    }
  }
  const update = Buffer.alloc(16);
  update.writeUInt8(0, 0);
  update.writeUInt16BE(1, 2);
  update.writeUInt16BE(640, 8);
  update.writeUInt16BE(360, 10);
  update.writeInt32BE(0, 12);
  return Buffer.concat([update, pixels]);
}

const rfbServer = createServer((request, response) => {
  response.writeHead(426, { 'content-type': 'text/plain' });
  response.end('WebSocket upgrade required');
});
rfbServer.on('upgrade', (request, socket, head) => {
  const key = String(request.headers['sec-websocket-key'] ?? '');
  if (!key) { socket.destroy(); return; }
  rfbConnections += 1;
  sockets.add(socket);
  socket.on('close', () => sockets.delete(socket));
  const accept = createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
  const protocol = String(request.headers['sec-websocket-protocol'] ?? '').split(',').map(value => value.trim()).includes('binary') ? 'Sec-WebSocket-Protocol: binary\r\n' : '';
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n${protocol}\r\n`);
  let stage = 0;
  let buffer = Buffer.alloc(0);
  const consume = chunk => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length >= 2) {
      const opcode = buffer[0] & 15;
      const masked = !!(buffer[1] & 128);
      let length = buffer[1] & 127;
      let offset = 2;
      if (length === 126) {
        if (buffer.length < 4) return;
        length = buffer.readUInt16BE(2);
        offset = 4;
      } else if (length === 127) {
        if (buffer.length < 10) return;
        const longLength = buffer.readBigUInt64BE(2);
        if (longLength > BigInt(1024 * 1024)) { socket.destroy(); return; }
        length = Number(longLength);
        offset = 10;
      }
      const maskOffset = offset;
      if (masked) offset += 4;
      if (buffer.length < offset + length) return;
      const payload = Buffer.from(buffer.subarray(offset, offset + length));
      if (masked) {
        const mask = buffer.subarray(maskOffset, maskOffset + 4);
        for (let index = 0; index < payload.length; index++) payload[index] ^= mask[index % 4];
      }
      buffer = buffer.subarray(offset + length);
      if (opcode === 8) { socket.end(websocketFrame(payload, 8)); return; }
      if (opcode === 9) { socket.write(websocketFrame(payload, 10)); continue; }
      if (opcode !== 2 && opcode !== 1) continue;
      if (stage === 0 && payload.toString('latin1').startsWith('RFB ')) {
        stage = 1;
        socket.write(websocketFrame(Buffer.from([1, 1])));
      } else if (stage === 1 && payload[0] === 1) {
        stage = 2;
        socket.write(websocketFrame(Buffer.alloc(4)));
      } else if (stage === 2 && payload.length === 1) {
        stage = 3;
        socket.write(websocketFrame(serverInit()));
        socket.write(websocketFrame(framebuffer()));
        frameUpdates += 1;
      }
    }
  };
  socket.on('data', consume);
  socket.on('error', () => socket.destroy());
  socket.write(websocketFrame(Buffer.from('RFB 003.008\n', 'latin1')));
  if (head.length) consume(head);
});

const screenshotServer = createServer((request, response) => {
  if (request.url !== '/screen.png') { response.writeHead(404); response.end(); return; }
  response.writeHead(200, { 'content-type': 'image/png', 'content-length': screenshot.length, 'cache-control': 'no-store' });
  response.end(screenshot);
});
const listen = server => new Promise(resolveListen => server.listen(0, '127.0.0.1', resolveListen));
const closeServer = server => new Promise(resolveClose => server.close(resolveClose));
await listen(rfbServer);
await listen(screenshotServer);
const rfbPort = rfbServer.address().port;
const screenshotPort = screenshotServer.address().port;
const { app, store } = await createApp({
  dbPath: resolve(root, 'db.sqlite'),
  workspaceRoot: resolve(root, 'work'),
  webRoot: resolve('apps/web/dist'),
  sandboxMode: 'process',
  env: {
    ANU_COMPUTER_NOVNC_URL: `ws://127.0.0.1:${rfbPort}`,
    ANU_COMPUTER_SCREENSHOT_URL: `http://127.0.0.1:${screenshotPort}/screen.png`,
  },
});
let browser;
const errors = [];
try {
  await app.listen({ host: '127.0.0.1', port: 0 });
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const user = store.webUser('computer@example.com', 'مختبر الحاسوب');
  const bot = store.createAgent(user.id, {
    name: 'ANU', role: 'مساعد شخصي', instructions: 'أنجز المهام بدقة.', personality: 'هادئ ودقيق',
    color: '#14C16F', shape: 'hexa', tools: ['notes', 'planner', 'calculator', 'files', 'web'], isPrimary: true,
  });
  const task = store.createTask(user.id, bot.id, 'اختبر عرض شاشة الحاسوب');
  store.updateTask(task.id, 'running', 'يعمل على الحاسوب: معاينة سطح المكتب', 40);

  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN ?? '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  page.on('console', message => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
  page.on('pageerror', error => errors.push(`page: ${error.message}`));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.getByRole('textbox', { name: 'البريد الإلكتروني', exact: true }).fill('computer@example.com');
  await page.getByRole('textbox', { name: 'الاسم', exact: true }).fill('مختبر الحاسوب');
  await page.getByRole('button', { name: 'المتابعة بالبريد الإلكتروني', exact: true }).click();
  await page.locator('.bot-row').filter({ hasText: 'ANU' }).click();
  await page.getByRole('textbox', { name: 'راسل ANU', exact: true }).waitFor({ state: 'visible' });
  const card = page.getByRole('button', { name: 'فتح شاشة حاسوب ANU', exact: true });
  await card.waitFor({ state: 'visible', timeout: 15000 });
  const image = card.locator('img');
  await image.waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.computer-live__screen img')?.naturalWidth === 640);
  const cardBounds = await card.boundingBox();
  assert.ok(cardBounds && cardBounds.x >= 0 && cardBounds.x + cardBounds.width <= 390);
  await card.scrollIntoViewIfNeeded();
  await page.screenshot({ path: resolve(shots, 'phone-computer-live-card.png'), fullPage: true, animations: 'disabled' });
  await card.click();
  const viewer = page.getByRole('dialog', { name: 'حاسوب ANU', exact: true });
  await viewer.waitFor({ state: 'visible' });
  const canvas = viewer.locator('canvas');
  try {
    await canvas.waitFor({ state: 'visible', timeout: 15000 });
  } catch (error) {
    console.error('COMPUTER_VIEWER_DIAGNOSTIC', { errors, viewer: await viewer.textContent() });
    await page.screenshot({ path: resolve(shots, 'phone-computer-failure.png'), fullPage: true });
    throw error;
  }
  await viewer.locator('.viewer__overlay').waitFor({ state: 'hidden', timeout: 15000 });
  try {
    await page.waitForFunction(() => {
      const element = document.querySelector('.viewer__screen canvas');
      if (!element || element.width !== 640 || element.height !== 360) return false;
      const data = element.getContext('2d').getImageData(0, 0, element.width, element.height).data;
      let green = false;
      let blue = false;
      for (let index = 0; index < data.length; index += 4096) {
        if (data[index + 1] > 100) green = true;
        if (data[index + 2] > 100) blue = true;
      }
      return green && blue;
    }, undefined, { timeout: 10000 });
  } catch (error) {
    const diagnostic = await canvas.evaluate(element => {
      const data = element.getContext('2d').getImageData(0, 0, element.width, element.height).data;
      return { width: element.width, height: element.height, samples: [0, 4096, 8192, 400000].map(offset => [...data.slice(offset, offset + 4)]) };
    });
    console.error('COMPUTER_PIXEL_DIAGNOSTIC', { diagnostic, rfbConnections, frameUpdates, errors });
    await page.screenshot({ path: resolve(shots, 'phone-computer-pixel-failure.png'), fullPage: true });
    throw error;
  }
  assert.ok(rfbConnections >= 1);
  assert.ok(frameUpdates >= 1);
  await page.screenshot({ path: resolve(shots, 'phone-computer-live.png'), fullPage: true, animations: 'disabled' });
  await viewer.getByRole('button', { name: 'إغلاق الحاسوب', exact: true }).click();
  await viewer.waitFor({ state: 'hidden' });

  const unauthenticated = await fetch(`${base}/api/bots/${bot.id}/screenshot`);
  assert.equal(unauthenticated.status, 401);
  const otherContext = await browser.newContext();
  await otherContext.request.post(`${base}/api/auth/dev`, { data: { email: 'other-computer@example.com', name: 'مستخدم آخر' } });
  const forbidden = await otherContext.request.get(`${base}/api/bots/${bot.id}/screenshot`);
  assert.equal(forbidden.status(), 404);
  await otherContext.close();
  assert.deepEqual(errors, [], errors.join('\n'));
  console.log('ANU_COMPUTER_VERIFIED');
} finally {
  await browser?.close();
  await app.close();
  for (const socket of sockets) socket.destroy();
  await closeServer(rfbServer);
  await closeServer(screenshotServer);
  rmSync(root, { recursive: true, force: true });
}
