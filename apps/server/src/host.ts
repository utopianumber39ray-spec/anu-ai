import { resolve } from 'node:path';

export class HostServices {
  readonly modelEnabled: boolean;
  readonly modelName?: string;
  private readonly modelUrl?: URL;
  private readonly modelKey?: string;
  private readonly searchUrl: URL;
  private readonly searchKey?: string;
  private readonly allowedHosts: Set<string>;
  private readonly modelTimeoutMs: number;
  private readonly searchTimeoutMs: number;

  constructor(env: NodeJS.ProcessEnv = process.env) {
    const modelUrl = env.ANU_MODEL_URL?.trim();
    const modelName = env.ANU_MODEL_NAME?.trim();
    const modelKey = env.ANU_MODEL_KEY;
    if ([modelUrl, modelName, modelKey].some(Boolean) && !(modelUrl && modelName && modelKey)) {
      throw new Error('MODEL_CONFIG_INCOMPLETE');
    }
    this.modelUrl = modelUrl ? endpoint(modelUrl) : undefined;
    this.modelName = modelName;
    this.modelKey = modelKey;
    this.modelEnabled = Boolean(this.modelUrl && this.modelName && this.modelKey);
    this.searchUrl = endpoint(env.ANU_SEARCH_URL || 'https://api.search.brave.com/res/v1/web/search');
    this.searchKey = env.ANU_SEARCH_KEY;
    this.modelTimeoutMs = duration(env.ANU_MODEL_TIMEOUT_MS, 120_000);
    this.searchTimeoutMs = duration(env.ANU_SEARCH_TIMEOUT_MS, 45_000);
    this.allowedHosts = new Set([
      'api.search.brave.com',
      ...String(env.ANU_ALLOWED_HOSTS ?? '').split(',').map(host => host.trim().toLowerCase()).filter(Boolean),
      this.modelUrl?.hostname,
      this.searchUrl.hostname,
    ].filter((host): host is string => Boolean(host)));
  }

  async call(method: string, params: unknown, signal: AbortSignal): Promise<unknown> {
    if (method === 'model') return this.model(params, signal);
    if (method === 'web_search') return this.search(params, signal);
    throw new Error('HOST_METHOD_NOT_ALLOWED');
  }

  private async model(params: unknown, signal: AbortSignal) {
    if (!this.modelEnabled) throw new Error('MODEL_NOT_CONFIGURED');
    this.assertAllowed(this.modelUrl!);
    const request = params as { messages?: unknown; tools?: unknown };
    if (!Array.isArray(request.messages) || request.messages.length > 40) throw new Error('MODEL_INVALID_MESSAGES');
    if (Buffer.byteLength(JSON.stringify(request.messages)) > 400_000) throw new Error('MODEL_INPUT_TOO_LARGE');
    if (!Array.isArray(request.tools) || request.tools.length > 6) throw new Error('MODEL_INVALID_TOOLS');
    const body = JSON.stringify({ model: this.modelName, messages: request.messages, tools: request.tools, stream: false });
    return this.request(this.modelUrl!, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${this.modelKey}` },
      body,
    }, signal, this.modelTimeoutMs, 'MODEL_REQUEST_TIMEOUT');
  }

  private async search(params: unknown, signal: AbortSignal) {
    if (!this.searchKey && this.searchUrl.hostname === 'api.search.brave.com') return { error: 'WEB_NOT_CONFIGURED' };
    const query = String((params as { query?: unknown }).query ?? '').trim();
    if (!query || query.length > 300) throw new Error('INVALID_SEARCH_QUERY');
    const url = new URL(this.searchUrl);
    url.search = '';
    url.searchParams.set('q', query);
    url.searchParams.set('count', '5');
    if (url.hostname !== 'api.search.brave.com') url.searchParams.set('format', 'json');
    this.assertAllowed(url);
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (this.searchKey) {
      if (url.hostname === 'api.search.brave.com') headers['X-Subscription-Token'] = this.searchKey;
      else headers.Authorization = `Bearer ${this.searchKey}`;
    }
    const data = await this.request(url, { headers }, signal, this.searchTimeoutMs, 'SEARCH_REQUEST_TIMEOUT');
    const web = data.web as { results?: unknown } | undefined;
    const results = Array.isArray(data.results) ? data.results : web?.results;
    if (!Array.isArray(results)) return { results: [] };
    return { results: results.slice(0, 6).map((item: Record<string, unknown>) => ({
      title: String(item.title ?? '').slice(0, 300),
      url: String(item.url ?? '').slice(0, 500),
      snippet: String(item.description ?? item.content ?? '').slice(0, 1000),
    })) };
  }

  private assertAllowed(url: URL) {
    if (!this.allowedHosts.has(url.hostname)) throw new Error('HOST_NOT_ALLOWED');
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error('SERVICE_URL_NOT_ALLOWED');
    if (url.protocol === 'http:' && !['127.0.0.1', 'localhost', '::1'].includes(url.hostname)) throw new Error('HTTPS_REQUIRED');
  }

  private async request(url: URL, init: RequestInit, signal: AbortSignal, timeoutMs: number, timeoutError: string): Promise<Record<string, unknown>> {
    this.assertAllowed(url);
    const timeout = AbortSignal.timeout(timeoutMs);
    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.any([signal, timeout]),
        redirect: 'error',
      });
      if (!response.ok) throw new Error(`SERVICE_HTTP_${response.status}`);
      const contentLength = Number(response.headers.get('content-length') ?? 0);
      if (contentLength > 1_000_000) throw new Error('SERVICE_RESPONSE_TOO_LARGE');
      const reader = response.body?.getReader();
      if (!reader) throw new Error('EMPTY_SERVICE_RESPONSE');
      const chunks: Uint8Array[] = [];
      let size = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 1_000_000) { await reader.cancel(); throw new Error('SERVICE_RESPONSE_TOO_LARGE'); }
        chunks.push(value);
      }
      return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
    } catch (error) {
      if (timeout.aborted) throw new Error(timeoutError);
      throw error;
    }
  }
}

function duration(value: string | undefined, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 1000 && parsed <= 3_600_000 ? parsed : fallback;
}

function endpoint(value: string): URL {
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error('INVALID_SERVICE_URL');
  if (url.protocol === 'http:' && !['127.0.0.1', 'localhost', '::1'].includes(url.hostname)) throw new Error('INSECURE_SERVICE_URL');
  return url;
}
