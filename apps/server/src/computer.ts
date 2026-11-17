import { createHash } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { connect as connectTcp } from 'node:net';
import type { Duplex } from 'node:stream';
import { connect as connectTls } from 'node:tls';

const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024;
const WEBSOCKET_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

function endpoint(value: unknown, protocols: string[]) {
  if (!value) return null;
  try {
    const url = new URL(String(value));
    if (!protocols.includes(url.protocol) || url.username || url.password) throw new Error('INVALID_COMPUTER_ENDPOINT');
    return url;
  } catch {
    throw new Error('INVALID_COMPUTER_ENDPOINT');
  }
}

export class ComputerGateway {
  private readonly socketUrl: URL | null;
  private readonly screenshotUrl: URL | null;
  private readonly clients = new Set<Duplex>();

  constructor(env: NodeJS.ProcessEnv) {
    this.socketUrl = endpoint(env.ANU_COMPUTER_NOVNC_URL, ['ws:', 'wss:']);
    this.screenshotUrl = endpoint(env.ANU_COMPUTER_SCREENSHOT_URL, ['http:', 'https:']);
  }

  state() {
    return {
      status: this.socketUrl ? 'running' as const : 'absent' as const,
      orgoId: null,
      error: null,
      screens: [],
    };
  }

  async screenshot() {
    if (!this.screenshotUrl) return null;
    const response = await fetch(this.screenshotUrl, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (response.status === 204) return null;
    if (!response.ok) throw new Error('COMPUTER_SCREENSHOT_UNAVAILABLE');
    const mimeType = String(response.headers.get('content-type') ?? '').split(';')[0].toLowerCase();
    if (!mimeType.startsWith('image/')) throw new Error('INVALID_COMPUTER_SCREENSHOT');
    const length = Number(response.headers.get('content-length') ?? 0);
    if (length > MAX_SCREENSHOT_BYTES) throw new Error('COMPUTER_SCREENSHOT_TOO_LARGE');
    const data = Buffer.from(await response.arrayBuffer());
    if (!data.length || data.length > MAX_SCREENSHOT_BYTES) throw new Error('INVALID_COMPUTER_SCREENSHOT');
    return { data, mimeType };
  }

  upgrade(request: IncomingMessage, client: Duplex, head: Buffer, authorize: (botId: string, cookie?: string) => boolean) {
    const match = /^\/api\/bots\/([^/]+)\/screen(?:\?|$)/.exec(request.url ?? '');
    if (!match) return false;
    let botId = '';
    try { botId = decodeURIComponent(match[1]); } catch { botId = ''; }
    if (!this.socketUrl || !botId || !authorize(botId, request.headers.cookie)) {
      client.end(`HTTP/1.1 ${this.socketUrl ? '401 Unauthorized' : '404 Not Found'}\r\nConnection: close\r\n\r\n`);
      return true;
    }
    this.clients.add(client);
    client.once('close', () => this.clients.delete(client));
    const target = this.socketUrl;
    const secure = target.protocol === 'wss:';
    const port = Number(target.port || (secure ? 443 : 80));
    const options = { host: target.hostname, port, servername: target.hostname };
    const upstream = secure ? connectTls(options) : connectTcp(options);
    let established = false;
    let received = Buffer.alloc(0);
    const timer = setTimeout(() => {
      if (!established) {
        client.end('HTTP/1.1 504 Gateway Timeout\r\nConnection: close\r\n\r\n');
        upstream.destroy();
      }
    }, 10_000);
    const close = () => {
      clearTimeout(timer);
      if (!client.destroyed) client.destroy();
      if (!upstream.destroyed) upstream.destroy();
    };
    client.once('close', close);
    client.on('error', close);
    upstream.once('error', () => {
      if (!established && !client.destroyed) client.end('HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n');
      close();
    });
    upstream.once('connect', () => {
      client.pause();
      const key = String(request.headers['sec-websocket-key'] ?? '');
      const protocol = request.headers['sec-websocket-protocol'];
      const headers = [
        `GET ${target.pathname}${target.search} HTTP/1.1`,
        `Host: ${target.host}`,
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Key: ${key}`,
        'Sec-WebSocket-Version: 13',
        ...(protocol ? [`Sec-WebSocket-Protocol: ${protocol}`] : []),
        '\r\n',
      ];
      upstream.write(headers.join('\r\n'));
    });
    upstream.on('data', chunk => {
      if (established) return;
      received = Buffer.concat([received, chunk]);
      const boundary = received.indexOf('\r\n\r\n');
      if (boundary < 0) {
        if (received.length > 32_768) close();
        return;
      }
      const header = received.subarray(0, boundary + 4);
      const status = /^HTTP\/1\.[01] 101 /i.exec(header.toString('latin1'));
      const key = String(request.headers['sec-websocket-key'] ?? '');
      const expected = createHash('sha1').update(`${key}${WEBSOCKET_GUID}`).digest('base64');
      if (!status || !new RegExp(`Sec-WebSocket-Accept:\\s*${expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*`, 'i').test(header.toString('latin1'))) {
        client.end('HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n');
        close();
        return;
      }
      established = true;
      clearTimeout(timer);
      upstream.pause();
      upstream.removeAllListeners('data');
      client.write(header);
      client.write(received.subarray(boundary + 4));
      upstream.pipe(client);
      client.pipe(upstream);
      if (head.length) upstream.write(head);
      client.resume();
      upstream.resume();
    });
    return true;
  }

  close() {
    for (const client of this.clients) client.destroy();
    this.clients.clear();
  }
}
