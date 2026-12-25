import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { Readable } from 'node:stream';
import { deflateRawSync } from 'node:zlib';
import { GitHubConsole, ConsoleError, normalizeConfig, DEFAULTS, isHighRiskTool } from '../lib/console.js';
import { GitHubClient, GitHubError, errorPayload, redact } from '../lib/github-client.js';
import { extractZipText } from '../lib/zip.js';
import { apply } from '../index.js';

const TOKEN = 'ghp_' + 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8';
const PR_SHA = 'a'.repeat(40);

function memoryCredentials(initial) {
  const map = new Map(initial ? [['dsh-github-console.token', { kind: 'api-key', key: initial }]] : []);
  return { map,
    async readRecord(key) { return map.get(key); },
    async modifyRecord(key, fn) { const next = await fn(map.get(key)); if (next === undefined) map.delete(key); else map.set(key, next); },
    async deleteRecord(key) { map.delete(key); },
  };
}

function fakeFetch(handler) {
  const calls = [];
  const fetchImpl = async (input, init = {}) => {
    const url = String(input); const method = init.method ?? 'GET'; const headers = Object.fromEntries(new Headers(init.headers).entries());
    const body = typeof init.body === 'string' && init.body ? JSON.parse(init.body) : undefined;
    const call = { url, method, headers, body, path: new URL(url).pathname, search: new URL(url).searchParams };
    calls.push(call);
    const out = await handler(call);
    if (out instanceof Response) return out;
    return new Response(out.body === undefined ? null : JSON.stringify(out.body), { status: out.status ?? 200, headers: { 'content-type': 'application/json', ...(out.headers ?? {}) } });
  };
  return { fetchImpl, calls };
}

function identityHandler(overrides = {}) {
  return async (call) => {
    if (overrides[`${call.method} ${call.path}`]) return overrides[`${call.method} ${call.path}`](call);
    if (call.method === 'GET' && call.path === '/user') return { body: { login: 'octocat', name: 'The Octocat', avatar_url: 'https://avatars.example/octocat', html_url: 'https://github.example/octocat' }, headers: { 'x-oauth-scopes': 'repo, read:user', 'x-ratelimit-limit': '5000', 'x-ratelimit-remaining': '4999', 'x-ratelimit-reset': '2000000000' } };
    if (call.method === 'GET' && call.path === '/rate_limit') return { body: { resources: { core: { limit: 5000, remaining: 4999, used: 1, reset: 2000000000 } } } };
    throw new Error(`Unhandled fake GitHub request: ${call.method} ${call.url}`);
  };
}

function makeConsole({ config = {}, token = TOKEN, handler = identityHandler(), credentials, persistPolicy, now } = {}) {
  const creds = credentials ?? memoryCredentials(token);
  const fake = fakeFetch(handler);
  const service = new GitHubConsole({ config, credentials: creds, persistPolicy, fetchImpl: fake.fetchImpl, ...(now ? { now } : {}) });
  return { service, creds, ...fake };
}

test('configuration defaults are safe and invalid whitelist entries are ignored', () => {
  assert.deepEqual(normalizeConfig({}).writeEnabled, false);
  assert.deepEqual(normalizeConfig({}).allowedRepos, []);
  assert.equal(normalizeConfig({}).apiBaseUrl, DEFAULTS.apiBaseUrl);
  const c = normalizeConfig({ apiBaseUrl: 'http://evil.example', writeEnabled: 'yes', allowedRepos: ['Acme/One', 'acme/one', 'bad', '../x/y', 'o/r', 4], maxItems: 999, timeoutMs: 1 });
  assert.equal(c.apiBaseUrl, DEFAULTS.apiBaseUrl);
  assert.equal(c.writeEnabled, false);
  assert.deepEqual(c.allowedRepos, ['Acme/One', 'o/r']);
  assert.equal(c.maxItems, 100);
  assert.equal(c.timeoutMs, 1000);
});

test('saving a token verifies first, stores it securely, and never returns or logs it', async () => {
  const fake = fakeFetch(identityHandler());
  const creds = memoryCredentials();
  const service = new GitHubConsole({ config: {}, credentials: creds, fetchImpl: fake.fetchImpl });
  const status = await service.rpc('saveToken', { token: TOKEN });
  assert.equal(status.connected, true);
  assert.equal(status.connection.login, 'octocat');
  assert.equal(status.connection.tokenType, 'classic PAT');
  assert.deepEqual(status.connection.scopes, ['repo', 'read:user']);
  assert.equal(creds.map.get('dsh-github-console.token').key, TOKEN);
  assert.equal(JSON.stringify(status).includes(TOKEN), false);
  assert.equal(fake.calls[0].headers.authorization, `Bearer ${TOKEN}`);
  assert.equal(fake.calls[1].path, '/rate_limit');
  const disconnected = await service.rpc('disconnect', {});
  assert.equal(disconnected.connected, false);
  assert.equal(disconnected.tokenConfigured, false);
  assert.equal(creds.map.size, 0);
});

test('a rejected token is not saved and upstream echoes are redacted', async () => {
  const fake = fakeFetch(() => ({ status: 401, body: { message: `Bad credentials for ${TOKEN}` } }));
  const creds = memoryCredentials();
  const service = new GitHubConsole({ config: {}, credentials: creds, fetchImpl: fake.fetchImpl });
  await assert.rejects(() => service.saveToken({ token: TOKEN }), (error) => error instanceof GitHubError && error.kind === 'auth' && !error.message.includes(TOKEN));
  assert.equal(creds.map.size, 0);
  assert.equal(fake.calls.length, 1);
  assert.match(errorPayload(new GitHubError('rate limited', { kind: 'rate_limited', status: 403, retryAfter: 60 })).message, /rate limited/);
  assert.equal(redact(`github_pat_${'x'.repeat(30)} Bearer abc.def`), '[redacted] [redacted]');
});

test('GitHub error classes distinguish auth, rate limits, conflicts, validation, and upstream failures', async () => {
  const token = 'ghp_' + 'z'.repeat(36);
  const make = (status, body, headers = {}) => new GitHubClient({ baseUrl: 'https://api.github.test', token, fetchImpl: async () => new Response(JSON.stringify(body), { status, headers }) });
  await assert.rejects(() => make(403, { message: 'API rate limit exceeded' }, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '2000000000' }).request('GET', 'user'), (e) => e.kind === 'rate_limited' && e.retryAfter > 0);
  await assert.rejects(() => make(429, { message: 'slow down' }, { 'retry-after': '17' }).request('GET', 'user'), (e) => e.kind === 'rate_limited' && e.retryAfter === 17);
  await assert.rejects(() => make(409, { message: 'Conflict' }).request('GET', 'user'), (e) => e.kind === 'conflict' && e.status === 409);
  await assert.rejects(() => make(422, { message: 'Validation Failed', errors: [{ field: 'title', code: 'missing_field' }] }).request('GET', 'user'), (e) => e.kind === 'validation' && /title: missing_field/.test(e.message));
  await assert.rejects(() => make(404, { message: 'Not Found' }).request('GET', 'user'), (e) => e.kind === 'not_found');
  await assert.rejects(() => make(502, { message: 'bad gateway' }).request('GET', 'user'), (e) => e.kind === 'upstream');
});

test('timed out requests produce a stable timeout error', async () => {
  const client = new GitHubClient({ baseUrl: 'http://127.0.0.1:9', token: TOKEN, timeoutMs: 5, fetchImpl: async (_url, init) => { await new Promise((resolve, reject) => { init.signal.addEventListener('abort', () => reject(init.signal.reason)); }); } });
  await assert.rejects(() => client.request('GET', 'user'), (e) => e.kind === 'timeout');
});

test('built-in transport talks to loopback HTTP without a custom fetch implementation', async (t) => {
  const seen = [];
  const server = http.createServer((req, res) => {
    seen.push({ url: req.url, auth: req.headers.authorization });
    if (req.url === '/user') {
      res.writeHead(200, { 'content-type': 'application/json', 'x-oauth-scopes': 'repo, read:user' });
      res.end(JSON.stringify({ login: 'loopback-user', name: 'Loopback', html_url: 'https://github.example/loopback-user' }));
    } else if (req.url === '/rate_limit') {
      res.writeHead(204);
      res.end();
    } else {
      res.writeHead(404, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ message: 'Not Found' }));
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const { port } = server.address();
  const client = new GitHubClient({ baseUrl: `http://127.0.0.1:${port}`, token: TOKEN, timeoutMs: 2000 });
  const identity = await client.getIdentity();
  assert.equal(identity.login, 'loopback-user');
  assert.deepEqual(identity.scopes, ['repo', 'read:user']);
  assert.equal(identity.rate, null, '204 rate_limit response is handled as an empty body');
  assert.equal(seen.length, 2);
  assert.ok(seen.every((entry) => entry.auth === `Bearer ${TOKEN}`));
});

test('built-in transport cancels hung requests on timeout', async (t) => {
  const server = http.createServer(() => { /* deliberately never respond */ });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); return new Promise((resolve) => server.close(resolve)); });
  const { port } = server.address();
  const client = new GitHubClient({ baseUrl: `http://127.0.0.1:${port}`, token: TOKEN, timeoutMs: 30 });
  await assert.rejects(() => client.request('GET', 'user'), (e) => e.kind === 'timeout');
});

test('client drops Authorization and GitHub headers on cross-origin redirects', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url: String(url), headers: new Headers(init.headers) });
    if (calls.length === 1) return new Response(null, { status: 302, headers: { location: 'https://signed.example.test/logs/run.zip?sig=abc' } });
    return new Response(Buffer.from('archive-bytes'), { status: 200 });
  };
  const client = new GitHubClient({ baseUrl: 'https://api.github.com', token: TOKEN, fetchImpl });
  const res = await client.request('GET', 'actions/runs/1/logs', { binary: true });
  assert.equal(res.data.toString(), 'archive-bytes');
  assert.equal(calls.length, 2);
  assert.equal(calls[0].headers.get('authorization'), `Bearer ${TOKEN}`);
  assert.equal(calls[1].headers.get('authorization'), null);
  assert.equal(calls[1].headers.get('x-github-api-version'), null);
});

test('client refuses non-loopback HTTP and escaping API paths', async () => {
  assert.throws(() => new GitHubClient({ baseUrl: 'http://github.example', token: TOKEN }), (e) => e.kind === 'config');
  const client = new GitHubClient({ baseUrl: 'https://api.github.com', token: TOKEN });
  assert.throws(() => client.url('//evil.example/steal'), (e) => e.kind === 'internal');
  const enterprise = new GitHubClient({ baseUrl: 'https://ghe.example/api/v3', token: TOKEN });
  assert.throws(() => enterprise.url('../../other'), (e) => e.kind === 'internal');
  assert.equal(enterprise.url('user').href, 'https://ghe.example/api/v3/user');
});

test('write gates reject before any network request', async () => {
  let handlerCalled = 0;
  const handler = () => { handlerCalled++; return { body: {} }; };
  const disabled = makeConsole({ handler });
  await assert.rejects(() => disabled.service.callTool('github_issue', { action: 'create', owner: 'acme', repo: 'widgets', title: 'Hi' }), (e) => e.code === 'write_disabled');
  assert.equal(handlerCalled, 0);
  const notAllowed = makeConsole({ config: { writeEnabled: true, allowedRepos: ['acme/other'] }, handler });
  await assert.rejects(() => notAllowed.service.callTool('github_issue', { action: 'create', owner: 'acme', repo: 'widgets', title: 'Hi' }), (e) => e.code === 'repo_not_allowed');
  assert.equal(handlerCalled, 0);
  const noToken = makeConsole({ config: { writeEnabled: true, allowedRepos: ['acme/widgets'] }, credentials: memoryCredentials(), handler });
  await assert.rejects(() => noToken.service.callTool('github_issue', { action: 'create', owner: 'acme', repo: 'widgets', title: 'Hi' }), (e) => e.code === 'auth_required');
  assert.equal(handlerCalled, 0);
});

test('write policy is persisted only through the user RPC, and updates the local gate', async () => {
  const saved = [];
  const { service } = makeConsole({ persistPolicy: async (changes) => { saved.push(changes); } });
  const out = await service.rpc('updatePolicy', { writeEnabled: true, allowedRepos: ['Acme/Widgets', 'acme/widgets'], defaultRepo: 'Acme/Widgets' });
  assert.deepEqual(saved, [{ writeEnabled: true, allowedRepos: ['Acme/Widgets'], defaultRepo: 'Acme/Widgets' }]);
  assert.equal(out.policy.writeEnabled, true);
  assert.equal(service.canWrite('acme', 'widgets'), true);
  await assert.rejects(() => service.rpc('updatePolicy', { allowedRepos: ['*'] }), (e) => e.code === 'invalid_request');
  await assert.rejects(() => service.rpc('setPolicy', { writeEnabled: true }), (e) => e.code === 'unknown_method');
});

test('createIssue writes only after both gates, maps the result, and never passes unknown fields', async () => {
  const { service, calls } = makeConsole({ config: { writeEnabled: true, allowedRepos: ['acme/widgets'] }, handler: async (call) => {
    if (call.method === 'POST' && call.path === '/repos/acme/widgets/issues') return { status: 201, body: { number: 7, title: call.body.title, body: call.body.body, state: 'open', user: { login: 'octocat' }, labels: call.body.labels.map((name) => ({ name, color: 'ededed' })), assignees: [], comments: 0, html_url: 'https://github.example/acme/widgets/issues/7' } };
    throw new Error(`Unhandled ${call.method} ${call.path}`);
  } });
  const res = await service.callTool('github_issue', { action: 'create', owner: 'acme', repo: 'widgets', title: 'Bug', body: 'Details', labels: ['bug'], assignees: [], token: 'ignored', writeEnabled: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, 'POST');
  assert.deepEqual(calls[0].body, { title: 'Bug', body: 'Details', labels: ['bug'], assignees: [] });
  assert.equal(res.issue.number, 7);
  assert.equal(res.issue.title, 'Bug');
  assert.equal(res.issue.truncated, false);
});

test('read lists filter pull requests out of issues and preserve explicit pagination', async () => {
  const handler = async (call) => {
    if (call.path === '/repos/acme/widgets/issues') return { body: [{ number: 1, title: 'Issue', state: 'open', user: { login: 'a' } }, { number: 2, title: 'PR', state: 'open', user: { login: 'b' }, pull_request: {} }], headers: { link: '<https://api.github.com/repositories/1/issues?page=3>; rel="next"' } };
    if (call.path === '/repos/acme/widgets/pulls') return { body: [{ number: 2, title: 'PR', state: 'open', user: { login: 'b' }, head: { ref: 'feature', sha: PR_SHA }, base: { ref: 'main', sha: PR_SHA } }] };
    throw new Error(`Unhandled ${call.method} ${call.path}`);
  };
  const { service, calls } = makeConsole({ handler });
  const issues = await service.callTool('github_issue', { action: 'list', owner: 'acme', repo: 'widgets', state: 'open', perPage: 50 });
  assert.deepEqual(issues.items.map((i) => i.number), [1]);
  assert.equal(issues.hasMore, true);
  assert.equal(issues.page, 1);
  assert.equal(calls[0].search.get('per_page'), '50');
  assert.equal(calls[0].search.get('state'), 'open');
  const pulls = await service.callTool('github_pr', { action: 'list', owner: 'acme', repo: 'widgets' });
  assert.equal(pulls.items[0].head.ref, 'feature');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(pulls)), pulls);
});

test('large issue bodies are clipped and explicitly marked truncated', async () => {
  const long = 'x'.repeat(1200);
  const { service } = makeConsole({ config: { maxBodyChars: 500 }, handler: async (call) => {
    if (call.path === '/repos/acme/widgets/issues/3') return { body: { number: 3, title: 'Long', body: long, state: 'open', user: { login: 'a' } } };
    if (call.path === '/repos/acme/widgets/issues/3/comments') return { body: [] };
    throw new Error(`Unhandled ${call.path}`);
  } });
  const res = await service.callTool('github_issue', { action: 'get', owner: 'acme', repo: 'widgets', number: 3 });
  assert.equal(res.truncated, true);
  assert.equal(res.issue.bodyTruncated, true);
  assert.equal(res.issue.body.length, 500);
});

test('issue details are available through the getIssue RPC used by the GUI', async () => {
  const { service, calls } = makeConsole({ handler: async (call) => {
    if (call.method === 'GET' && call.path === '/repos/acme/widgets/issues/3') return { body: { number: 3, title: 'Selected issue', body: 'Details', state: 'open', user: { login: 'a' } } };
    if (call.method === 'GET' && call.path === '/repos/acme/widgets/issues/3/comments') return { body: [{ id: 1, body: 'A comment', user: { login: 'b' } }] };
    throw new Error(`Unhandled ${call.method} ${call.path}`);
  } });
  const res = await service.rpc('getIssue', { owner: 'acme', repo: 'widgets', number: 3 });
  assert.equal(res.issue.number, 3);
  assert.equal(res.issue.title, 'Selected issue');
  assert.equal(res.comments[0].body, 'A comment');
  assert.equal(calls.length, 2);
  // Keep the earlier internal alias working for existing callers.
  const alias = await service.rpc('issue', { owner: 'acme', repo: 'widgets', number: 3 });
  assert.equal(alias.issue.number, 3);
});

test('repository listing accepts the GUI empty query, trims searches, and still rejects oversized queries', async () => {
  const repo = (id, name) => ({
    id, name, full_name: `kernpad/${name}`, owner: { login: 'kernpad' }, private: false,
    html_url: `https://github.com/kernpad/${name}`, default_branch: 'main',
  });
  const { service, calls } = makeConsole({ handler: async (call) => {
    if (call.path === '/user/repos') return { body: [repo(1, 'first')], headers: {} };
    if (call.path === '/search/repositories') return { body: { total_count: 1, incomplete_results: false, items: [repo(2, 'matched')] } };
    throw new Error(`Unhandled ${call.method} ${call.path}`);
  } });

  // This is the exact initial RPC sent by ReposView after connecting.
  const initial = await service.rpc('listRepos', { query: '', page: 1 });
  assert.equal(initial.query, '');
  assert.deepEqual(initial.items.map((item) => item.fullName), ['kernpad/first']);
  assert.equal(calls[0].path, '/user/repos');
  assert.equal(calls[0].search.get('affiliation'), 'owner,collaborator,organization_member');
  assert.equal(calls[0].search.get('sort'), 'updated');

  // Omitted and whitespace-only queries also mean "all accessible repositories".
  const omitted = await service.listRepos({ page: 2, perPage: 2 });
  assert.equal(omitted.query, '');
  assert.equal(omitted.page, 2);
  assert.equal(calls[1].path, '/user/repos');
  await service.listRepos({ query: '   ' });
  assert.equal(calls[2].path, '/user/repos');

  // Non-blank queries search by repository name, with surrounding whitespace removed.
  const searched = await service.rpc('listRepos', { query: '  widgets  ', page: 1 });
  assert.equal(searched.query, 'widgets');
  assert.deepEqual(searched.items.map((item) => item.fullName), ['kernpad/matched']);
  assert.equal(calls[3].path, '/search/repositories');
  assert.equal(calls[3].search.get('q'), 'widgets in:name');

  // Relaxing the empty default must not relax the query length or type constraints.
  const before = calls.length;
  await assert.rejects(() => service.rpc('listRepos', { query: 'x'.repeat(201), page: 1 }), (e) => e.code === 'invalid_request' && /at most 200/.test(e.message));
  await assert.rejects(() => service.rpc('listRepos', { query: 42, page: 1 }), (e) => e.code === 'invalid_request' && /must be a string/.test(e.message));
  assert.equal(calls.length, before);
});

test('merge via RPC needs a one-time server confirmation bound to the current PR head', async () => {
  const { service, calls } = makeConsole({
    config: { writeEnabled: true, allowedRepos: ['acme/widgets'] },
    handler: async (call) => {
      if (call.method === 'GET' && call.path === '/repos/acme/widgets/pulls/5') return { body: { number: 5, title: 'Ship it', state: 'open', merged: false, head: { ref: 'feature', sha: PR_SHA }, base: { ref: 'main' }, user: { login: 'a' } } };
      if (call.method === 'PUT' && call.path === '/repos/acme/widgets/pulls/5/merge') return { body: { sha: 'b'.repeat(40), merged: true, message: 'Pull Request successfully merged' } };
      throw new Error(`Unhandled ${call.method} ${call.path}`);
    },
  });
  await assert.rejects(() => service.rpc('mergePull', { owner: 'acme', repo: 'widgets', number: 5 }), (e) => e.code === 'unknown_method');
  assert.equal(calls.length, 0);
  const prepared = await service.rpc('prepareAction', { action: 'merge', owner: 'acme', repo: 'widgets', number: 5, mergeMethod: 'squash' });
  assert.equal(prepared.preview.headSha, PR_SHA);
  assert.equal(prepared.preview.mergeMethod, 'squash');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, 'GET');
  const confirmed = await service.rpc('confirmAction', { confirmationId: prepared.confirmationId });
  assert.equal(confirmed.result.merged, true);
  assert.equal(calls[1].method, 'PUT');
  assert.deepEqual(calls[1].body, { merge_method: 'squash', sha: PR_SHA });
  await assert.rejects(() => service.rpc('confirmAction', { confirmationId: prepared.confirmationId }), (e) => e.code === 'confirmation_invalid');
  assert.equal(calls.length, 2);
});

test('confirmation cannot be forged, does not survive disconnect, and expires', async () => {
  let now = 1000000;
  const { service, creds } = makeConsole({
    config: { writeEnabled: true, allowedRepos: ['acme/widgets'] }, now: () => now,
    handler: async (call) => {
      if (call.method === 'GET' && call.path === '/repos/acme/widgets/actions/runs/42') return { body: { id: 42, name: 'CI', status: 'in_progress', conclusion: null, head_branch: 'main' } };
      if (call.method === 'POST' && call.path.endsWith('/actions/runs/42/cancel')) return { status: 202, body: {} };
      throw new Error(`Unhandled ${call.method} ${call.path}`);
    },
  });
  await assert.rejects(() => service.rpc('confirmAction', { confirmationId: 'forged-confirmation-token' }), (e) => e.code === 'confirmation_invalid');
  const first = await service.rpc('prepareAction', { action: 'cancel', owner: 'acme', repo: 'widgets', runId: 42 });
  await service.rpc('disconnect', {});
  await assert.rejects(() => service.rpc('confirmAction', { confirmationId: first.confirmationId }), (e) => e.code === 'confirmation_invalid');
  creds.map.set('dsh-github-console.token', { kind: 'api-key', key: TOKEN });
  const second = await service.rpc('prepareAction', { action: 'cancel', owner: 'acme', repo: 'widgets', runId: 42 });
  now += 5 * 60 * 1000 + 1;
  await assert.rejects(() => service.rpc('confirmAction', { confirmationId: second.confirmationId }), (e) => e.code === 'confirmation_invalid');
});

test('Actions rerun preconditions and confirmations are enforced', async () => {
  let conclusion = 'failure';
  const { service, calls } = makeConsole({
    config: { writeEnabled: true, allowedRepos: ['acme/widgets'] },
    handler: async (call) => {
      if (call.method === 'GET' && call.path === '/repos/acme/widgets/actions/runs/42') return { body: { id: 42, name: 'CI', status: 'completed', conclusion, display_title: 'Tests', run_number: 9, head_branch: 'main' } };
      if (call.method === 'POST' && call.path.endsWith('/actions/runs/42/rerun-failed-jobs')) return { status: 201, body: {} };
      throw new Error(`Unhandled ${call.method} ${call.path}`);
    },
  });
  await assert.rejects(() => service.rpc('prepareAction', { action: 'rerun', owner: 'acme', repo: 'widgets', runId: 42.5 }), (e) => e.code === 'invalid_request');
  const prepared = await service.rpc('prepareAction', { action: 'rerun', owner: 'acme', repo: 'widgets', runId: 42 });
  const done = await service.rpc('confirmAction', { confirmationId: prepared.confirmationId });
  assert.equal(done.result.accepted, true);
  assert.equal(calls[1].method, 'POST');
  conclusion = 'success';
  await assert.rejects(() => service.rpc('prepareAction', { action: 'rerun', owner: 'acme', repo: 'widgets', runId: 42 }), (e) => e.code === 'conflict');
  await assert.rejects(() => service.callTool('github_actions', { action: 'dispatch', owner: 'acme', repo: 'widgets' }), (e) => e.code === 'unknown_action');
});

test('high-risk native approval and normal tool flow are wired through tools/pre-execute', async () => {
  const registered = { tools: [], routes: [], listeners: {}, disposers: [] };
  const ctx = {
    get(key) { return key === 'configEditor' ? undefined : undefined; }, fiber: { entry: {} }, credentials: memoryCredentials(),
    effect(fn) { const dispose = fn(); if (typeof dispose === 'function') registered.disposers.push(dispose); },
    on(event, fn) { registered.listeners[event] = fn; },
    webServer: { register(route) { registered.routes.push(route); return () => {}; } },
    tools: { register(tool) { registered.tools.push(tool); return () => {}; } },
  };
  apply(ctx, {});
  assert.deepEqual(registered.tools.map((t) => t.name), ['github_status', 'github_repo', 'github_issue', 'github_pr', 'github_actions']);
  for (const route of registered.routes) assert.equal(route.auth, 'required');
  assert.equal(typeof registered.listeners['tools/pre-execute'], 'function');
  const askMerge = await registered.listeners['tools/pre-execute']({ name: 'github_pr', arguments: { action: 'merge', owner: 'acme', repo: 'widgets', number: 5 } }, async () => ({ kind: 'allow' }));
  assert.equal(askMerge.kind, 'ask');
  assert.match(askMerge.displayReason.en, /Merge pull request #5 in acme\/widgets/);
  assert.match(askMerge.displayReason.zh, /合并拉取请求/);
  assert.equal((await registered.listeners['tools/pre-execute']({ name: 'github_pr', arguments: { action: 'get' } }, async () => ({ kind: 'allow' }))).kind, 'allow');
  assert.equal((await registered.listeners['tools/pre-execute']({ name: 'github_issue', arguments: { action: 'create' } }, async () => ({ kind: 'allow' }))).kind, 'allow');
  assert.equal(isHighRiskTool('github_issue', 'create'), false);
  assert.equal(isHighRiskTool('github_actions', 'rerun'), true);
  assert.equal(isHighRiskTool('github_actions', 'cancel'), true);
  assert.equal(registered.tools[0].output.render({}, { ok: true })[0].type, 'text');
  for (const dispose of registered.disposers.reverse()) dispose();
});

test('RPC route enforces method, same-origin header, content type, JSON shape, and safe responses', async () => {
  const registered = { tools: [], routes: [], listeners: {}, disposers: [] };
  const ctx = {
    get() { return undefined; }, fiber: { entry: {} }, credentials: memoryCredentials(),
    effect(fn) { const dispose = fn(); if (typeof dispose === 'function') registered.disposers.push(dispose); },
    on(event, fn) { registered.listeners[event] = fn; }, webServer: { register(route) { registered.routes.push(route); return () => {}; } }, tools: { register(tool) { registered.tools.push(tool); return () => {}; } },
  };
  apply(ctx, {});
  const route = registered.routes[0];
  assert.equal(route.path, '/dsh-github-console/rpc');
  async function invoke({ method = 'POST', headers = {}, body = '' }) {
    const req = Readable.from(body ? [Buffer.from(body)] : []); Object.assign(req, { method, headers });
    const res = { headersSent: false, writableEnded: false, status: 0, headers: {}, body: '', setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, writeHead(status, headers) { this.status = status; for (const [k, v] of Object.entries(headers)) this.headers[k.toLowerCase()] = v; this.headersSent = true; }, end(chunk) { this.body += chunk ?? ''; this.writableEnded = true; } };
    await route.handler(req, res);
    return { status: res.status, headers: res.headers, json: JSON.parse(res.body) };
  }
  const good = { 'content-type': 'application/json', 'x-dsh-github-console': '1', host: '127.0.0.1:23842', origin: 'http://127.0.0.1:23842' };
  assert.equal((await invoke({ method: 'GET', headers: good })).status, 405);
  assert.equal((await invoke({ headers: { ...good, origin: 'https://evil.example' }, body: '{}' })).status, 403);
  assert.equal((await invoke({ headers: { ...good, 'x-dsh-github-console': '' }, body: '{}' })).status, 403);
  assert.equal((await invoke({ headers: { ...good, 'content-type': 'text/plain' }, body: '{}' })).status, 415);
  assert.equal((await invoke({ headers: good, body: '{oops' })).status, 400);
  assert.equal((await invoke({ headers: good, body: '{"method":42}' })).status, 400);
  const ok = await invoke({ headers: good, body: JSON.stringify({ method: 'status', params: {} }) });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.ok, true);
  assert.equal(ok.json.result.connected, false);
  assert.equal(ok.headers['cache-control'], 'no-store');
  assert.equal(ok.headers['x-content-type-options'], 'nosniff');
  const unknown = await invoke({ headers: good, body: JSON.stringify({ method: 'mergePull', params: {} }) });
  assert.equal(unknown.json.ok, false);
  assert.equal(unknown.json.error.code, 'unknown_method');
  for (const dispose of registered.disposers.reverse()) dispose();
});

function makeZip(files) {
  const locals = []; const centrals = []; let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name, 'utf8'); const raw = Buffer.from(file.text, 'utf8');
    const compressed = deflateRawSync(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt32LE(compressed.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(0x031e, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x800, 8); central.writeUInt16LE(8, 10);
    central.writeUInt32LE(compressed.length, 20); central.writeUInt32LE(raw.length, 24); central.writeUInt16LE(name.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, name, compressed); centrals.push(central, name);
    offset += local.length + name.length + compressed.length;
  }
  const dir = Buffer.concat(centrals); const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(files.length, 8); eocd.writeUInt16LE(files.length, 10); eocd.writeUInt32LE(dir.length, 12); eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, dir, eocd]);
}

test('ZIP reader extracts deflated log members and bounds expansion', () => {
  const zip = makeZip([{ name: '2_second.txt', text: 'second log' }, { name: '1_first.txt', text: 'first log\nline 2' }]);
  const files = extractZipText(zip);
  assert.deepEqual(files.map((f) => f.name), ['2_second.txt', '1_first.txt']);
  assert.equal(files[1].text, 'first log\nline 2');
  assert.throws(() => extractZipText(Buffer.from('not a zip')), /ZIP/);
  const oversized = extractZipText(makeZip([{ name: 'huge.txt', text: 'a'.repeat(5000) }]), { maxEntryBytes: 1000 });
  assert.equal(oversized[0].truncated, true);
  assert.match(oversized[0].text, /omitted/);
});

test('Actions logs follow the signed redirect without credentials and are clipped explicitly', async () => {
  const archive = makeZip([{ name: '1_test.txt', text: 'A'.repeat(900) }, { name: '2_other.txt', text: 'B'.repeat(900) }]);
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url: String(url), headers: new Headers(init.headers) });
    if (calls.length === 1) return new Response(null, { status: 302, headers: { location: 'https://logs.example.test/signed.zip' } });
    return new Response(archive, { status: 200 });
  };
  const creds = memoryCredentials(TOKEN);
  const service = new GitHubConsole({ config: { maxLogChars: 1000 }, credentials: creds, fetchImpl });
  const result = await service.callTool('github_actions', { action: 'logs', owner: 'acme', repo: 'widgets', runId: 9 });
  assert.equal(result.truncated, true);
  assert.ok(result.text.length <= 1000);
  assert.match(result.text, /===== 1_test\.txt =====/);
  assert.equal(result.maxChars, 1000);
  assert.equal(calls[0].headers.get('authorization'), `Bearer ${TOKEN}`);
  assert.equal(calls[1].headers.get('authorization'), null);
});

test('comment and review aliases are mapped and invalid inputs fail before network access', async () => {
  let calls = [];
  const { service } = makeConsole({ config: { writeEnabled: true, allowedRepos: ['acme/widgets'] }, handler: async (call) => {
    calls.push(call);
    if (call.path.endsWith('/issues/4/comments')) return { status: 201, body: { id: 100, body: call.body.body, user: { login: 'octocat' } } };
    if (call.path.endsWith('/pulls/4/reviews')) return { status: 200, body: { id: 200, body: call.body.body, state: call.body.event, user: { login: 'octocat' } } };
    throw new Error(`Unhandled ${call.method} ${call.path}`);
  } });
  const comment = await service.callTool('github_issue', { action: 'comment', owner: 'acme', repo: 'widgets', number: 4, commentBody: 'hello' });
  assert.equal(comment.comment.body, 'hello');
  assert.deepEqual(calls[0].body, { body: 'hello' });
  const pullComment = await service.callTool('github_pr', { action: 'comment', owner: 'acme', repo: 'widgets', number: 4, commentBody: 'PR note' });
  assert.equal(pullComment.comment.body, 'PR note');
  assert.equal(calls[1].path, '/repos/acme/widgets/issues/4/comments');
  const review = await service.callTool('github_pr', { action: 'review', owner: 'acme', repo: 'widgets', number: 4, event: 'REQUEST_CHANGES', reviewBody: 'Please fix' });
  assert.equal(review.review.state, 'REQUEST_CHANGES');
  assert.deepEqual(calls[2].body, { event: 'REQUEST_CHANGES', body: 'Please fix' });
  const before = calls.length;
  await assert.rejects(() => service.callTool('github_pr', { action: 'review', owner: 'acme', repo: 'widgets', number: 4, event: 'REQUEST_CHANGES', reviewBody: '   ' }), (e) => e.code === 'invalid_request');
  await assert.rejects(() => service.callTool('github_issue', { action: 'create', owner: '../x', repo: 'widgets', title: 'bad' }), (e) => e.code === 'invalid_request');
  await assert.rejects(() => service.callTool('github_issue', { action: 'create', owner: 'acme', repo: 'widgets', title: 'x'.repeat(257) }), (e) => e.code === 'invalid_request');
  assert.equal(calls.length, before);
});

test('createPull accepts slash-separated head branches and owner:branch, but rejects malformed refs before network access', async () => {
  const calls = [];
  const { service } = makeConsole({ config: { writeEnabled: true, allowedRepos: ['acme/widgets'] }, handler: async (call) => {
    calls.push(call);
    if (call.method === 'POST' && call.path === '/repos/acme/widgets/pulls') {
      return { status: 201, body: { number: 9, title: call.body.title, body: call.body.body, state: 'open', draft: call.body.draft, user: { login: 'octocat' }, head: { ref: call.body.head, sha: PR_SHA }, base: { ref: call.body.base, sha: PR_SHA } } };
    }
    throw new Error(`Unhandled ${call.method} ${call.path}`);
  } });
  const plain = await service.callTool('github_pr', { action: 'create', owner: 'acme', repo: 'widgets', title: 'Feature branch PR', head: 'feature/manual-pr', base: 'release/next', body: 'Details' });
  assert.equal(plain.pull.number, 9);
  assert.equal(plain.pull.head.ref, 'feature/manual-pr');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(plain)), plain);
  assert.deepEqual(calls[0].body, { title: 'Feature branch PR', body: 'Details', head: 'feature/manual-pr', base: 'release/next', draft: false });
  const fork = await service.callTool('github_pr', { action: 'create', owner: 'acme', repo: 'widgets', title: 'Fork PR', head: 'contributor:feature/nested-name', base: 'main', draft: true });
  assert.equal(fork.pull.head.ref, 'contributor:feature/nested-name');
  assert.equal(calls[1].body.draft, true);
  const sent = calls.length;
  for (const bad of [
    { head: 'feature//gap', base: 'main' },
    { head: 'owner:/leading', base: 'main' },
    { head: 'feature/trailing/', base: 'main' },
    { head: 'feature/../escape', base: 'main' },
    { head: 'main', base: 'bad base' },
    { head: 'main', base: 'team//gap' },
  ]) {
    await assert.rejects(() => service.callTool('github_pr', { action: 'create', owner: 'acme', repo: 'widgets', title: 'Invalid', ...bad }), (e) => e.code === 'invalid_request');
  }
  assert.equal(calls.length, sent);
});
