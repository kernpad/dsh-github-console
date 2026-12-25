import http from 'node:http';
import https from 'node:https';
import tls from 'node:tls';

const TOKEN_PATTERNS = [
  /github_pat_[A-Za-z0-9_]{20,}/g,
  /gh[pousr]_[A-Za-z0-9]{20,}/g,
  /Bearer\s+[A-Za-z0-9._~+/=-]+/gi,
];

export class GitHubError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = 'GitHubError';
    this.kind = options.kind ?? 'api_error';
    this.status = options.status ?? 0;
    this.retryAfter = options.retryAfter;
    this.documentationUrl = options.documentationUrl;
    this.details = options.details;
    this.code = 'github_error';
  }
}

export function redact(text, token = '') {
  let out = String(text ?? '');
  if (token) out = out.split(token).join('[redacted]');
  for (const pattern of TOKEN_PATTERNS) out = out.replace(pattern, '[redacted]');
  return out;
}

export function normalizeBaseUrl(input) {
  let url;
  try { url = new URL(String(input ?? 'https://api.github.com')); }
  catch { throw new GitHubError('The configured GitHub API URL is not a valid URL.', { kind: 'config' }); }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) {
    throw new GitHubError('The GitHub API URL must use HTTPS (HTTP is allowed only for loopback testing).', { kind: 'config' });
  }
  if (url.username || url.password || url.search || url.hash) throw new GitHubError('The GitHub API URL must not contain credentials, a query, or a fragment.', { kind: 'config' });
  url.pathname = url.pathname.replace(/\/+$/, '') + '/';
  return url;
}

export function detectTokenType(token) {
  if (token.startsWith('github_pat_')) return 'fine-grained PAT';
  if (token.startsWith('ghp_')) return 'classic PAT';
  if (token.startsWith('gho_')) return 'OAuth token';
  if (token.startsWith('ghu_')) return 'GitHub App user token';
  if (token.startsWith('ghs_')) return 'GitHub App installation token';
  if (token.startsWith('ghr_')) return 'GitHub App refresh token';
  return 'unknown token type';
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol === 'https:' || (local && url.protocol === 'http:')) return url;
  } catch { /* invalid redirect */ }
  return null;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Node's fetch() uses only its bundled Mozilla store unless the host process
// was started with --use-system-ca. DSH may run behind an enterprise/OS trust
// root that Node's bundled store does not contain, so the default transport
// adds the OS trust store (when Node exposes it) while keeping normal hostname
// and certificate verification enabled. Supplying fetchImpl still overrides
// this transport for tests and embedding.
function systemTrustedFetch(url, init = {}) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const lib = target.protocol === 'https:' ? https : http;
    const headers = { ...(init.headers ?? {}) };
    let payload;
    if (init.body !== undefined && init.body !== null) {
      payload = typeof init.body === 'string' ? Buffer.from(init.body, 'utf8') : init.body;
      if (!Object.keys(headers).some((key) => key.toLowerCase() === 'content-length')) {
        headers['Content-Length'] = Buffer.byteLength(payload);
      }
    }
    const options = {
      method: init.method ?? 'GET',
      headers,
      signal: init.signal,
    };
    if (lib === https && typeof tls.getCACertificates === 'function') {
      try {
        const bundled = tls.getCACertificates('default') ?? tls.rootCertificates;
        const system = tls.getCACertificates('system');
        options.ca = [...new Set([...bundled, ...system])];
      } catch {
        // Older/custom Node builds may not expose the system trust store; the
        // runtime's normal default trust settings remain in effect.
      }
    }
    const request = lib.request(target, options, (response) => {
      const chunks = [];
      let total = 0;
      response.on('data', (chunk) => {
        chunks.push(chunk);
        total += chunk.length;
        // Respect the same ceiling as GitHubClient's binary limit so a hostile
        // or misbehaving redirect target cannot make us buffer without bound.
        if (total > 16 * 1024 * 1024) {
          request.destroy(new Error('Response exceeded the transport safety limit.'));
        }
      });
      response.on('end', () => {
        const responseHeaders = new Headers();
        for (const [key, value] of Object.entries(response.headers)) {
          if (value !== undefined) responseHeaders.set(key, Array.isArray(value) ? value.join(', ') : String(value));
        }
        const status = response.statusCode ?? 0;
        const empty = status === 204 || status === 304 || init.method === 'HEAD';
        resolve(new Response(empty ? null : Buffer.concat(chunks), {
          status,
          statusText: response.statusMessage ?? '',
          headers: responseHeaders,
        }));
      });
      response.on('error', reject);
    });
    request.on('error', reject);
    if (payload !== undefined) request.write(payload);
    request.end();
  });
}

export class GitHubClient {
  constructor(options = {}) {
    this.base = normalizeBaseUrl(options.baseUrl);
    this.baseOrigin = this.base.origin;
    this.token = options.token ?? '';
    this.timeoutMs = options.timeoutMs ?? 20000;
    this.fetchImpl = options.fetchImpl ?? systemTrustedFetch;
    this.maxRedirects = options.maxRedirects ?? 3;
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? sleep;
  }

  url(relative, query) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(relative) || relative.startsWith('//')) throw new GitHubError('Absolute API paths are not allowed.', { kind: 'internal' });
    const url = new URL(String(relative).replace(/^\/+/, ''), this.base);
    if (url.origin !== this.baseOrigin || !url.pathname.startsWith(this.base.pathname)) throw new GitHubError('The API path escaped the configured GitHub endpoint.', { kind: 'internal' });
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
      }
    }
    return url;
  }

  async request(method, relative, options = {}) {
    // Use a ref'd timer rather than AbortSignal.timeout(): Node 22's timeout
    // signal is unref'd, so a request that only waits on abort (for example a
    // test double or a transport without an active socket) may never settle
    // before the event loop drains. The timer also spans redirects and body
    // reads, and is always cleared once the request settles.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      return await this.requestWithSignal(method, relative, options, controller.signal);
    } catch (error) {
      if (controller.signal.aborted && !(error instanceof GitHubError)) {
        throw new GitHubError('The GitHub request timed out. Check the network and try again.', { kind: 'timeout' });
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  async requestWithSignal(method, relative, options, signal) {
    let url = this.url(relative, options.query);
    let verb = method.toUpperCase();
    let body = options.body === undefined ? undefined : JSON.stringify(options.body);
    const timeout = signal;
    let response;
    for (let hop = 0; ; hop++) {
      const sameOrigin = url.origin === this.baseOrigin;
      const headers = { Accept: options.accept ?? 'application/vnd.github+json' };
      if (sameOrigin) {
        headers['X-GitHub-Api-Version'] = '2022-11-28';
        headers['User-Agent'] = 'dsh-github-console/1.0.0';
        if (this.token) headers.Authorization = `Bearer ${this.token}`;
      }
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      try {
        response = await this.fetchImpl(url, { method: verb, headers, body, redirect: 'manual', signal: timeout });
      } catch (error) {
        if (error?.name === 'TimeoutError' || error?.name === 'AbortError' || timeout.aborted) throw new GitHubError('The GitHub request timed out. Check the network and try again.', { kind: 'timeout' });
        throw new GitHubError('Could not reach GitHub. Check the network or API URL and try again.', { kind: 'network' });
      }
      if (![301, 302, 303, 307, 308].includes(response.status)) break;
      const location = response.headers.get('location');
      if (!location) break;
      if (hop >= this.maxRedirects) throw new GitHubError('GitHub returned too many redirects.', { kind: 'redirect' });
      const next = safeUrl(new URL(location, url).href);
      if (!next) throw new GitHubError('GitHub redirected to an unsupported URL.', { kind: 'redirect' });
      // Drain the redirect response so its connection can be reused.
      try { await response.body?.cancel(); } catch { /* best effort */ }
      if (response.status === 303 || ((response.status === 301 || response.status === 302) && verb === 'POST')) { verb = 'GET'; body = undefined; }
      url = next;
    }

    if (!response.ok) {
      let payload = null;
      let text = '';
      try { text = await response.text(); payload = text ? JSON.parse(text) : null; } catch { /* non-JSON error body */ }
      throw this.classifyError(response.status, response.headers, payload, text);
    }

    const meta = { status: response.status, headers: response.headers };
    if (options.binary) {
      const length = Number(response.headers.get('content-length') ?? 0);
      if (length && length > (options.maxBytes ?? 12 * 1024 * 1024)) {
        try { await response.body?.cancel(); } catch { /* ignore */ }
        throw new GitHubError('The downloaded archive is larger than the safety limit.', { kind: 'too_large', status: response.status });
      }
      const array = await response.arrayBuffer();
      if (array.byteLength > (options.maxBytes ?? 12 * 1024 * 1024)) throw new GitHubError('The downloaded archive is larger than the safety limit.', { kind: 'too_large', status: response.status });
      return { data: Buffer.from(array), ...meta };
    }
    if (response.status === 204) return { data: null, ...meta };
    const text = await response.text();
    if (options.raw) return { data: text, ...meta };
    if (!text) return { data: null, ...meta };
    try { return { data: JSON.parse(text), ...meta }; }
    catch { throw new GitHubError('GitHub returned an unexpected non-JSON response.', { kind: 'protocol', status: response.status }); }
  }

  classifyError(status, headers, payload, rawText) {
    const upstream = redact(typeof payload?.message === 'string' ? payload.message : rawText.slice(0, 240), this.token);
    const documentationUrl = typeof payload?.documentation_url === 'string' && /^https:\/\//.test(payload.documentation_url) ? payload.documentation_url : undefined;
    const opts = { status, documentationUrl };
    const remaining = headers.get('x-ratelimit-remaining');
    const retryAfterHeader = headers.get('retry-after');
    const reset = Number(headers.get('x-ratelimit-reset'));
    const resetSeconds = Number.isFinite(reset) && reset > 0 ? Math.max(0, reset - Math.floor(this.now() / 1000)) : undefined;
    const rateLimited = status === 429 || (status === 403 && (remaining === '0' || retryAfterHeader !== null || /rate limit|abuse detection/i.test(upstream)));
    if (rateLimited) {
      let retryAfter = retryAfterHeader !== null && /^\d+$/.test(retryAfterHeader) ? Number(retryAfterHeader) : resetSeconds;
      return new GitHubError('GitHub rate limit reached. Wait before retrying; no request was retried automatically.', { ...opts, kind: 'rate_limited', retryAfter });
    }
    if (status === 401) return new GitHubError('GitHub rejected the credential (401). Reconnect with a valid, unexpired token.', { ...opts, kind: 'auth' });
    if (status === 403) return new GitHubError(`GitHub denied the request (403). Check token permissions and repository access.${upstream ? ` ${upstream}` : ''}`, { ...opts, kind: 'forbidden' });
    if (status === 404) return new GitHubError('GitHub returned 404: the resource was not found or the token lacks permission to see it.', { ...opts, kind: 'not_found' });
    if (status === 409) return new GitHubError('GitHub reported a conflict (409). The resource changed or cannot be updated in its current state. Refresh and try again.', { ...opts, kind: 'conflict' });
    if (status === 422) {
      let details = '';
      if (Array.isArray(payload?.errors)) {
        details = payload.errors.slice(0, 4).map((item) => typeof item === 'string' ? item : [item?.field, item?.code, item?.message].filter(Boolean).join(': ')).filter(Boolean).join('; ');
      }
      return new GitHubError(`GitHub could not validate the request (422).${details ? ` ${redact(details, this.token).slice(0, 500)}` : upstream ? ` ${upstream}` : ''}`, { ...opts, kind: 'validation' });
    }
    if (status >= 500) return new GitHubError(`GitHub is temporarily unavailable (${status}). Try again later.`, { ...opts, kind: 'upstream' });
    return new GitHubError(`GitHub rejected the request (${status}).${upstream ? ` ${upstream}` : ''}`, { ...opts, kind: 'api_error' });
  }

  async getIdentity() {
    const user = await this.request('GET', 'user');
    let rate = null;
    try {
      const limits = await this.request('GET', 'rate_limit');
      const core = limits.data?.resources?.core;
      if (core) rate = { limit: core.limit, remaining: core.remaining, used: core.used, reset: core.reset, resource: 'core' };
    } catch (error) {
      if (error?.kind === 'auth') throw error;
      const limit = user.headers.get('x-ratelimit-limit');
      if (limit) rate = { limit: Number(limit), remaining: Number(user.headers.get('x-ratelimit-remaining')), reset: Number(user.headers.get('x-ratelimit-reset')), resource: 'core' };
    }
    const scopeHeader = user.headers.get('x-oauth-scopes');
    const scopes = scopeHeader === null ? null : scopeHeader.split(',').map((s) => s.trim()).filter(Boolean);
    return {
      login: user.data.login,
      name: user.data.name ?? null,
      avatarUrl: user.data.avatar_url ?? null,
      htmlUrl: user.data.html_url ?? null,
      tokenType: detectTokenType(this.token),
      scopes,
      rate,
      acceptedScopes: user.headers.get('x-accepted-oauth-scopes') ?? null,
    };
  }
}

export function errorPayload(error) {
  if (error instanceof GitHubError) {
    const out = { code: 'github_error', message: redact(error.message), kind: error.kind, status: error.status || undefined };
    if (error.retryAfter !== undefined) out.retryAfter = error.retryAfter;
    if (error.code && error.code !== 'github_error') out.code = error.code;
    return out;
  }
  if (error?.code && /^[a-z_]+$/.test(error.code) && typeof error.message === 'string') {
    return { code: error.code, message: redact(error.message) };
  }
  return { code: 'internal_error', message: 'An unexpected error occurred while handling the GitHub request.' };
}
