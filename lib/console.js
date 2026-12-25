import { randomBytes } from 'node:crypto';
import { GitHubClient, GitHubError, normalizeBaseUrl } from './github-client.js';
import { extractZipText } from './zip.js';

export const DEFAULTS = Object.freeze({
  apiBaseUrl: 'https://api.github.com',
  writeEnabled: false,
  allowedRepos: [],
  defaultRepo: '',
  timeoutMs: 20000,
  maxItems: 30,
  maxBodyChars: 20000,
  maxLogChars: 30000,
});

export class ConsoleError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ConsoleError';
    this.code = code;
  }
}

const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const BRANCH_RE = /^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/;
const HEAD_BRANCH_RE = /^(?:[A-Za-z0-9_.-]+:)?[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/;
const LOGIN_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})(?:\[bot\])?$/;
const SHA_RE = /^[0-9a-fA-F]{7,40}$/;
const WRITE_METHODS = new Set(['createIssue', 'commentIssue', 'updateIssue', 'createPull', 'commentPull', 'reviewPull']);
const HIGH_RISK = Object.freeze({
  'github_pr:merge': 'merge',
  'github_actions:rerun': 'rerun',
  'github_actions:cancel': 'cancel',
});

export function isHighRiskTool(name, action) {
  return Object.hasOwn(HIGH_RISK, `${name}:${action}`);
}

const clampInt = (value, fallback, min, max) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
};

export function normalizeConfig(raw = {}) {
  const input = raw && typeof raw === 'object' ? raw : {};
  let base = DEFAULTS.apiBaseUrl;
  try { base = normalizeBaseUrl(input.apiBaseUrl ?? DEFAULTS.apiBaseUrl).href.replace(/\/$/, ''); } catch { /* reported on first request */ }
  const repos = [];
  const seen = new Set();
  if (Array.isArray(input.allowedRepos)) {
    for (const value of input.allowedRepos) {
      const slug = String(value ?? '').trim();
      if (!REPO_RE.test(slug) || slug.split('/').some((part) => part === '.' || part === '..')) continue;
      if (!seen.has(slug.toLowerCase()) && repos.length < 100) { seen.add(slug.toLowerCase()); repos.push(slug); }
    }
  }
  const def = typeof input.defaultRepo === 'string' ? input.defaultRepo.trim() : '';
  return {
    apiBaseUrl: base,
    writeEnabled: input.writeEnabled === true,
    allowedRepos: repos,
    defaultRepo: REPO_RE.test(def) && !def.split('/').some((part) => part === '.' || part === '..') ? def : '',
    timeoutMs: clampInt(input.timeoutMs, DEFAULTS.timeoutMs, 1000, 120000),
    maxItems: clampInt(input.maxItems, DEFAULTS.maxItems, 1, 100),
    maxBodyChars: clampInt(input.maxBodyChars, DEFAULTS.maxBodyChars, 500, 200000),
    maxLogChars: clampInt(input.maxLogChars, DEFAULTS.maxLogChars, 500, 200000),
  };
}

function fail(message) { throw new ConsoleError('invalid_request', message); }
function object(value, what = 'params') {
  if (value === undefined || value === null) return {};
  if (typeof value !== 'object' || Array.isArray(value)) fail(`${what} must be an object.`);
  return value;
}
function text(value, name, { required = false, min = 1, max = 256, trim = true } = {}) {
  if (value === undefined || value === null) {
    if (required) fail(`${name} is required.`);
    return undefined;
  }
  if (typeof value !== 'string') fail(`${name} must be a string.`);
  const out = trim ? value.trim() : value;
  if ((required || min > 0) && out.length < min) fail(`${name} must be at least ${min} character(s).`);
  if (out.length > max) fail(`${name} must be at most ${max} characters.`);
  return out;
}
function integer(value, name, { required = false, min = 1, max = Number.MAX_SAFE_INTEGER, fallback } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) fail(`${name} is required.`);
    return fallback;
  }
  const number = typeof value === 'number' ? value : (typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN);
  if (!Number.isSafeInteger(number) || number < min || number > max) fail(`${name} must be an integer between ${min} and ${max}.`);
  return number;
}
function boolean(value, name, { required = false, fallback = false } = {}) {
  if (value === undefined || value === null) {
    if (required) fail(`${name} is required.`);
    return fallback;
  }
  if (typeof value !== 'boolean') fail(`${name} must be a boolean.`);
  return value;
}
function slug(owner, repo) {
  const o = text(owner, 'owner', { required: true, max: 100 });
  const r = text(repo, 'repo', { required: true, max: 100 });
  if (!REPO_RE.test(`${o}/${r}`) || o === '.' || o === '..' || r === '.' || r === '..') fail('owner and repo must form a valid owner/repository slug.');
  return { owner: o, repo: r, full: `${o}/${r}` };
}
function stringList(value, name, { maxItems = 20, maxLength = 50, pattern } = {}) {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value) || value.length > maxItems) fail(`${name} must be an array with at most ${maxItems} items.`);
  return value.map((item) => {
    if (typeof item !== 'string') fail(`${name} must contain strings.`);
    const out = item.trim();
    if (!out || out.length > maxLength || (pattern && !pattern.test(out))) fail(`${name} contains an invalid value.`);
    return out;
  }).filter((item, index, list) => list.indexOf(item) === index);
}
function cleanPath(value) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string') fail('path must be a string.');
  const path = value.trim().replace(/^\/+|\/+$/g, '');
  if (path.length > 1024 || path.includes('\\') || path.includes('\0')) fail('path is not valid.');
  if (path && path.split('/').some((part) => part === '' || part === '.' || part === '..')) fail('path must not contain empty, dot, or parent segments.');
  return path;
}
function encPath(path) { return path.split('/').map(encodeURIComponent).join('/'); }
function hasNext(headers) { return /rel="next"/.test(headers.get('link') ?? ''); }
function clip(value, max) {
  const string = typeof value === 'string' ? value : '';
  if (string.length <= max) return { text: string, clipped: false };
  return { text: string.slice(0, Math.max(0, max - 1)) + '…', clipped: true };
}

function mapUser(user) {
  if (!user || typeof user !== 'object') return null;
  return { login: user.login ?? 'unknown', avatarUrl: user.avatar_url ?? null, htmlUrl: user.html_url ?? null };
}
function mapLabel(label) {
  return { name: label?.name ?? '', color: label?.color ?? null, description: label?.description ? String(label.description).slice(0, 200) : null };
}
function mapMilestone(m) {
  return m ? { number: m.number, title: m.title, state: m.state } : null;
}
function mapRepo(repo) {
  const limits = { description: clip(repo.description ?? '', 500) };
  return {
    id: repo.id, name: repo.name, fullName: repo.full_name, owner: mapUser(repo.owner), private: !!repo.private, visibility: repo.visibility ?? (repo.private ? 'private' : 'public'),
    description: limits.description.text, descriptionTruncated: limits.description.clipped, htmlUrl: repo.html_url, defaultBranch: repo.default_branch,
    stars: repo.stargazers_count ?? 0, forks: repo.forks_count ?? 0, openIssues: repo.open_issues_count ?? 0, language: repo.language ?? null,
    updatedAt: repo.updated_at ?? null, pushedAt: repo.pushed_at ?? null, archived: !!repo.archived, fork: !!repo.fork,
    permissions: repo.permissions ? { admin: !!repo.permissions.admin, push: !!repo.permissions.push, pull: !!repo.permissions.pull } : null,
    truncated: limits.description.clipped,
  };
}
function mapComment(comment, maxBody) {
  const body = clip(comment?.body ?? '', maxBody);
  return { id: comment?.id, body: body.text, bodyTruncated: body.clipped, user: mapUser(comment?.user), createdAt: comment?.created_at ?? null, updatedAt: comment?.updated_at ?? null, htmlUrl: comment?.html_url ?? null, authorAssociation: comment?.author_association ?? null, truncated: body.clipped };
}
function mapIssueSummary(issue) {
  return {
    number: issue.number, title: issue.title, state: issue.state, stateReason: issue.state_reason ?? null, user: mapUser(issue.user), labels: (issue.labels ?? []).map(mapLabel),
    assignees: (issue.assignees ?? []).map(mapUser), comments: issue.comments ?? 0, createdAt: issue.created_at ?? null, updatedAt: issue.updated_at ?? null, closedAt: issue.closed_at ?? null, htmlUrl: issue.html_url ?? null, locked: !!issue.locked,
  };
}
function mapIssueDetail(issue, maxBody) {
  const body = clip(issue.body ?? '', maxBody);
  return { ...mapIssueSummary(issue), body: body.text, bodyTruncated: body.clipped, milestone: mapMilestone(issue.milestone), truncated: body.clipped };
}
function mapReview(review, maxBody) {
  const body = clip(review?.body ?? '', maxBody);
  return { id: review?.id, user: mapUser(review?.user), body: body.text, bodyTruncated: body.clipped, state: review?.state ?? null, submittedAt: review?.submitted_at ?? null, commitId: review?.commit_id ?? null, htmlUrl: review?.html_url ?? null, authorAssociation: review?.author_association ?? null, truncated: body.clipped };
}
function mapPullSummary(pr) {
  const item = {
    number: pr.number, title: pr.title, state: pr.state, draft: !!pr.draft, user: mapUser(pr.user), labels: (pr.labels ?? []).map(mapLabel),
    head: pr.head ? { ref: pr.head.ref, sha: pr.head.sha, label: pr.head.label ?? null } : null, base: pr.base ? { ref: pr.base.ref, sha: pr.base.sha, label: pr.base.label ?? null } : null,
    createdAt: pr.created_at ?? null, updatedAt: pr.updated_at ?? null, closedAt: pr.closed_at ?? null, mergedAt: pr.merged_at ?? null, htmlUrl: pr.html_url ?? null,
    comments: pr.comments ?? 0, reviewComments: pr.review_comments ?? 0,
    mergeable: typeof pr.mergeable === 'boolean' ? pr.mergeable : null, mergeableState: pr.mergeable_state ?? null, merged: !!pr.merged, mergeCommitSha: pr.merge_commit_sha ?? null,
    assignees: (pr.assignees ?? []).map(mapUser), requestedReviewers: (pr.requested_reviewers ?? []).map(mapUser),
  };
  // DSH tool results must be lossless JSON. GitHub omits these counters in list
  // responses, so only attach them when the API actually returned a value.
  for (const [key, value] of Object.entries({ commits: pr.commits, additions: pr.additions, deletions: pr.deletions, changedFiles: pr.changed_files })) {
    if (value !== undefined) item[key] = value;
  }
  return item;
}
function mapPullDetail(pr, maxBody) {
  const body = clip(pr.body ?? '', maxBody);
  return { ...mapPullSummary(pr), body: body.text, bodyTruncated: body.clipped, truncated: body.clipped };
}
function mapCommit(item, maxMessage = 500) {
  const message = clip(item?.commit?.message ?? '', maxMessage);
  return { sha: item?.sha, shortSha: typeof item?.sha === 'string' ? item.sha.slice(0, 7) : '', title: (item?.commit?.message ?? '').split('\n')[0].slice(0, 240), message: message.text, messageTruncated: message.clipped, authorName: item?.commit?.author?.name ?? null, authorLogin: item?.author?.login ?? null, date: item?.commit?.author?.date ?? item?.commit?.committer?.date ?? null, htmlUrl: item?.html_url ?? null, truncated: message.clipped };
}
function mapRun(run) {
  return { id: run.id, name: run.name, displayTitle: run.display_title ?? run.name, runNumber: run.run_number, runAttempt: run.run_attempt, event: run.event, status: run.status, conclusion: run.conclusion ?? null, workflowId: run.workflow_id, headBranch: run.head_branch ?? null, headSha: run.head_sha, actor: mapUser(run.actor ?? run.triggering_actor), createdAt: run.created_at ?? null, updatedAt: run.updated_at ?? null, runStartedAt: run.run_started_at ?? null, htmlUrl: run.html_url ?? null };
}
function mapJob(job) {
  return { id: job.id, name: job.name, status: job.status, conclusion: job.conclusion ?? null, startedAt: job.started_at ?? null, completedAt: job.completed_at ?? null, htmlUrl: job.html_url ?? null, runnerName: job.runner_name ?? null, steps: (job.steps ?? []).slice(0, 60).map((step) => ({ number: step.number, name: step.name, status: step.status, conclusion: step.conclusion ?? null })) };
}
function cleanLogs(input) {
  return String(input).replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
}

export class GitHubConsole {
  constructor({ config, credentials, persistPolicy, fetchImpl, now = Date.now, random = () => randomBytes(24).toString('hex'), log = () => {} }) {
    this.config = normalizeConfig(config);
    this.credentials = credentials;
    this.persistPolicy = persistPolicy;
    this.fetchImpl = fetchImpl;
    this.now = now;
    this.random = random;
    this.log = log;
    this.pending = new Map();
  }

  policy() {
    const c = this.config;
    return { apiBaseUrl: c.apiBaseUrl, writeEnabled: c.writeEnabled, allowedRepos: [...c.allowedRepos], defaultRepo: c.defaultRepo, timeoutMs: c.timeoutMs, maxItems: c.maxItems, maxBodyChars: c.maxBodyChars, maxLogChars: c.maxLogChars };
  }

  canWrite(owner, repo) {
    return this.config.writeEnabled && this.config.allowedRepos.some((entry) => entry.toLowerCase() === `${owner}/${repo}`.toLowerCase());
  }

  async storedToken() {
    if (!this.credentials) return null;
    const record = await this.credentials.readRecord('dsh-github-console.token');
    return record?.kind === 'api-key' && typeof record.key === 'string' && record.key.length > 0 ? record.key : null;
  }

  makeClient(token) {
    return new GitHubClient({ baseUrl: this.config.apiBaseUrl, timeoutMs: this.config.timeoutMs, token, fetchImpl: this.fetchImpl });
  }

  async readClient() {
    const token = await this.storedToken();
    if (!token) throw new ConsoleError('auth_required', 'GitHub is not connected. Add a personal access token in GitHub Console first.');
    return this.makeClient(token);
  }

  async writeClient(owner, repo) {
    if (!this.config.writeEnabled) throw new ConsoleError('write_disabled', 'Writes are disabled. The user must enable writes in GitHub Console settings first.');
    if (!this.canWrite(owner, repo)) throw new ConsoleError('repo_not_allowed', `Writes to ${owner}/${repo} are blocked: this repository is not on the local allowlist.`);
    return this.readClient();
  }

  async status() {
    const token = await this.storedToken();
    const result = { connected: false, tokenConfigured: !!token, connection: null, connectionError: null, policy: this.policy() };
    if (!token) return result;
    try {
      result.connection = await this.makeClient(token).getIdentity();
      result.connected = true;
    } catch (error) {
      result.connectionError = error instanceof GitHubError ? error.message : 'The saved GitHub credential could not be verified.';
    }
    return result;
  }

  async saveToken(params) {
    const p = object(params);
    const token = text(p.token, 'token', { required: true, min: 20, max: 512 });
    if (/\s/.test(token)) fail('token must not contain whitespace.');
    if (!/^[A-Za-z0-9_.-]+$/.test(token)) fail('token contains characters that are not valid in a GitHub token.');
    const client = this.makeClient(token);
    const identity = await client.getIdentity();
    if (!this.credentials) throw new ConsoleError('credential_store_unavailable', 'Secure credential storage is unavailable in this host.');
    try {
      await this.credentials.modifyRecord('dsh-github-console.token', async () => ({ kind: 'api-key', key: token }));
    } catch {
      throw new ConsoleError('credential_store_failed', 'GitHub verified the token, but the host could not store it securely. No token was saved.');
    }
    const stored = await this.storedToken();
    if (stored !== token) throw new ConsoleError('credential_store_failed', 'The host did not retain the token. Check the credential store and try again.');
    this.pending.clear();
    return { connected: true, tokenConfigured: true, connection: { ...identity, tokenType: identity.tokenType }, connectionError: null, policy: this.policy() };
  }

  async disconnect() {
    if (this.credentials) await this.credentials.deleteRecord('dsh-github-console.token');
    this.pending.clear();
    return this.status();
  }

  async updatePolicy(params) {
    if (typeof this.persistPolicy !== 'function') throw new ConsoleError('policy_unavailable', 'Settings persistence is unavailable. Open plugin settings to change the policy.');
    const p = object(params);
    if (p.writeEnabled !== undefined && typeof p.writeEnabled !== 'boolean') fail('writeEnabled must be a boolean.');
    let allowedRepos;
    if (p.allowedRepos !== undefined) {
      if (!Array.isArray(p.allowedRepos) || p.allowedRepos.length > 100) fail('allowedRepos must be an array of at most 100 repositories.');
      const seen = new Set();
      allowedRepos = [];
      for (const raw of p.allowedRepos) {
        const entry = text(raw, 'allowedRepos entry', { required: true, max: 201 });
        if (!REPO_RE.test(entry) || entry.split('/').some((part) => part === '.' || part === '..')) fail('Every allowedRepos entry must be in exact owner/repository form.');
        const key = entry.toLowerCase();
        if (!seen.has(key)) { seen.add(key); allowedRepos.push(entry); }
      }
    }
    let defaultRepo;
    if (p.defaultRepo !== undefined) {
      if (typeof p.defaultRepo !== 'string') fail('defaultRepo must be a string.');
      defaultRepo = p.defaultRepo.trim();
      if (defaultRepo && (!REPO_RE.test(defaultRepo) || defaultRepo.split('/').some((part) => part === '.' || part === '..'))) fail('defaultRepo must be empty or in owner/repository form.');
    }
    const changes = {};
    if (p.writeEnabled !== undefined) changes.writeEnabled = p.writeEnabled;
    if (allowedRepos !== undefined) changes.allowedRepos = allowedRepos;
    if (defaultRepo !== undefined) changes.defaultRepo = defaultRepo;
    if (Object.keys(changes).length === 0) fail('No policy fields were supplied.');
    try { await this.persistPolicy(changes); }
    catch (error) { throw new ConsoleError('policy_save_failed', error instanceof Error ? error.message : 'The policy could not be saved.'); }
    this.config = normalizeConfig({ ...this.config, ...changes });
    return { policy: this.policy() };
  }

  pageOptions(p, fallback, max = 100) {
    return { page: integer(p.page, 'page', { fallback: 1, min: 1, max: 100000 }), perPage: integer(p.perPage ?? p.limit, 'perPage', { fallback, min: 1, max }) };
  }

  async listRepos(input) {
    // The GUI sends query: '' for its default "all accessible repositories" load.
    // An omitted or blank query is valid here; only a non-blank search is bounded by max.
    const p = object(input); const query = text(p.query, 'query', { min: 0, max: 200 }) ?? ''; const { page, perPage } = this.pageOptions(p, Math.min(this.config.maxItems, 100), 100);
    const client = await this.readClient();
    let items;
    let totalCount;
    let extra = {};
    if (query) {
      const res = await client.request('GET', 'search/repositories', { query: { q: `${query} in:name`, per_page: perPage, page } });
      items = res.data?.items ?? []; totalCount = res.data?.total_count; extra = { incompleteResults: !!res.data?.incomplete_results };
    } else {
      const res = await client.request('GET', 'user/repos', { query: { affiliation: 'owner,collaborator,organization_member', visibility: 'all', sort: 'updated', per_page: perPage, page } });
      items = Array.isArray(res.data) ? res.data : [];
      extra = { hasMore: hasNext(res.headers) || items.length === perPage };
    }
    const mapped = items.slice(0, perPage).map(mapRepo);
    return { items: mapped, page, perPage, hasMore: extra.hasMore ?? items.length === perPage, ...(totalCount !== undefined ? { totalCount, incompleteResults: extra.incompleteResults } : {}), query, truncated: mapped.some((item) => item.truncated) };
  }

  async repo(input) {
    const p = object(input); const { owner, repo, full } = slug(p.owner, p.repo);
    const client = await this.readClient();
    const res = await client.request('GET', `repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`);
    let readme = null;
    try {
      const raw = await client.request('GET', `repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/readme`, { accept: 'application/vnd.github.raw+json', raw: true });
      const clipped = clip(typeof raw.data === 'string' ? raw.data : '', this.config.maxBodyChars);
      readme = { text: clipped.text, truncated: clipped.clipped };
    } catch (error) {
      if (!(error instanceof GitHubError && error.kind === 'not_found')) throw error;
    }
    return { repo: mapRepo(res.data), fullName: full, readme, canWrite: this.canWrite(owner, repo), truncated: !!readme?.truncated };
  }

  async branches(input) {
    const p = object(input); const { owner, repo } = slug(p.owner, p.repo); const { page, perPage } = this.pageOptions(p, Math.min(this.config.maxItems, 100), 100);
    const client = await this.readClient();
    const res = await client.request('GET', `repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches`, { query: { per_page: perPage, page } });
    const items = (Array.isArray(res.data) ? res.data : []).map((b) => ({ name: b.name, protected: !!b.protected, sha: b.commit?.sha ?? null }));
    return { items, page, perPage, hasMore: hasNext(res.headers) || items.length === perPage };
  }

  async contents(input) {
    const p = object(input); const { owner, repo } = slug(p.owner, p.repo); const path = cleanPath(p.path); const ref = text(p.ref, 'ref', { max: 255 });
    const client = await this.readClient();
    const endpoint = `repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents${path ? `/${encPath(path)}` : ''}`;
    const res = await client.request('GET', endpoint, { query: { ref } });
    const raw = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
    const items = raw.map((entry) => ({ name: entry.name, path: entry.path, type: entry.type === 'dir' ? 'dir' : entry.type === 'file' ? 'file' : 'other', size: entry.size ?? 0, sha: entry.sha ?? null }));
    items.sort((a, b) => (a.type === 'dir' ? 0 : 1) - (b.type === 'dir' ? 0 : 1) || a.name.localeCompare(b.name));
    return { items, path, ref: ref ?? null };
  }

  async file(input) {
    const p = object(input); const { owner, repo } = slug(p.owner, p.repo); const path = cleanPath(p.path); if (!path) fail('path is required when reading a file.'); const ref = text(p.ref, 'ref', { max: 255 });
    const client = await this.readClient();
    const res = await client.request('GET', `repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encPath(path)}`, { query: { ref } });
    const entry = res.data;
    if (!entry || Array.isArray(entry) || entry.type !== 'file') fail('path does not point to a file.');
    const base = { path: entry.path, size: entry.size ?? 0, sha: entry.sha ?? null };
    if (typeof entry.content !== 'string' || entry.encoding !== 'base64') return { ...base, isBinary: false, text: null, truncated: true, reason: 'too_large_or_unavailable' };
    const buffer = Buffer.from(entry.content, 'base64');
    const isBinary = buffer.subarray(0, 8192).includes(0);
    if (isBinary) return { ...base, isBinary: true, text: null, truncated: false, reason: 'binary' };
    const byteLimit = Math.max(4096, this.config.maxBodyChars * 4);
    const slice = buffer.subarray(0, Math.min(buffer.length, byteLimit));
    const clipped = clip(slice.toString('utf8'), this.config.maxBodyChars);
    return { ...base, isBinary: false, text: clipped.text, truncated: clipped.clipped || slice.length < buffer.length };
  }

  async commits(input) {
    const p = object(input); const { owner, repo } = slug(p.owner, p.repo); const { page, perPage } = this.pageOptions(p, Math.min(this.config.maxItems, 100), 100);
    const ref = text(p.ref ?? p.sha, 'ref', { max: 255 }); const path = cleanPath(p.path) || undefined;
    const client = await this.readClient();
    const res = await client.request('GET', `repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits`, { query: { sha: ref, path, per_page: perPage, page } });
    const items = (Array.isArray(res.data) ? res.data : []).map((item) => mapCommit(item, 500));
    return { items, page, perPage, hasMore: hasNext(res.headers) || items.length === perPage, truncated: items.some((item) => item.truncated) };
  }

  issueInput(input, { needNumber = true } = {}) {
    const p = object(input); const { owner, repo } = slug(p.owner, p.repo);
    return { p, owner, repo, number: integer(p.number, 'number', { required: needNumber, min: 1 }), base: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues` };
  }

  async listIssues(input) {
    const p = object(input); const { owner, repo, base } = this.issueInput(p, { needNumber: false }); const { page, perPage } = this.pageOptions(p, Math.min(this.config.maxItems, 100), 100);
    const state = text(p.state, 'state', { max: 10 }) ?? 'open'; if (!['open', 'closed', 'all'].includes(state)) fail('state must be open, closed, or all.');
    const client = await this.readClient();
    const res = await client.request('GET', base, { query: { state, sort: 'updated', direction: 'desc', per_page: perPage, page } });
    const items = (Array.isArray(res.data) ? res.data : []).filter((item) => !item.pull_request).map(mapIssueSummary);
    return { items, page, perPage, hasMore: hasNext(res.headers) || items.length >= perPage, state };
  }

  async getIssue(input) {
    const { number, base } = this.issueInput(input); const client = await this.readClient();
    const res = await client.request('GET', `${base}/${number}`);
    const commentsRes = await client.request('GET', `${base}/${number}/comments`, { query: { per_page: 100, page: 1 } });
    const comments = (Array.isArray(commentsRes.data) ? commentsRes.data : []).map((c) => mapComment(c, this.config.maxBodyChars));
    return { issue: mapIssueDetail(res.data, this.config.maxBodyChars), comments, commentsHasMore: hasNext(commentsRes.headers), truncated: comments.some((c) => c.truncated) || (res.data.body ?? '').length > this.config.maxBodyChars };
  }

  issueFields(p, { creating }) {
    const fields = {};
    const title = text(p.title, 'title', { required: creating, max: 256 }); if (title !== undefined) fields.title = title;
    const body = text(p.body, 'body', { required: false, min: 0, max: 65536, trim: false }); if (body !== undefined) fields.body = body;
    if (!creating) {
      const state = text(p.state, 'state', { max: 10 }); if (state !== undefined) { if (!['open', 'closed'].includes(state)) fail('state must be open or closed.'); fields.state = state; }
      const reason = text(p.stateReason, 'stateReason', { max: 20 }); if (reason !== undefined) { if (!['completed', 'not_planned', 'reopened'].includes(reason)) fail('stateReason must be completed, not_planned, or reopened.'); fields.state_reason = reason; }
    }
    const labels = stringList(p.labels, 'labels', { maxItems: 20, maxLength: 50 }); if (labels !== undefined) fields.labels = labels;
    const assignees = stringList(p.assignees, 'assignees', { maxItems: 10, maxLength: 47, pattern: LOGIN_RE }); if (assignees !== undefined) fields.assignees = assignees;
    return fields;
  }

  async createIssue(input) {
    const { p, owner, repo, base } = this.issueInput(input, { needNumber: false }); const fields = this.issueFields(p, { creating: true });
    const client = await this.writeClient(owner, repo);
    const res = await client.request('POST', base, { body: fields });
    return { issue: mapIssueDetail(res.data, this.config.maxBodyChars) };
  }

  async commentIssue(input) {
    const { p, owner, repo, base, number } = this.issueInput(input); const body = text(p.body, 'body', { required: true, min: 1, max: 65536, trim: false });
    const client = await this.writeClient(owner, repo);
    const res = await client.request('POST', `${base}/${number}/comments`, { body: { body } });
    return { comment: mapComment(res.data, this.config.maxBodyChars) };
  }

  async updateIssue(input) {
    const { p, owner, repo, base, number } = this.issueInput(input); const fields = this.issueFields(p, { creating: false });
    if (Object.keys(fields).length === 0) fail('Provide at least one field to update: title, body, state, stateReason, labels, or assignees.');
    const client = await this.writeClient(owner, repo);
    const res = await client.request('PATCH', `${base}/${number}`, { body: fields });
    return { issue: mapIssueDetail(res.data, this.config.maxBodyChars) };
  }

  pullInput(input, { needNumber = true } = {}) {
    const p = object(input); const { owner, repo } = slug(p.owner, p.repo);
    return { p, owner, repo, number: integer(p.number, 'number', { required: needNumber, min: 1 }), base: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls` };
  }

  async listPulls(input) {
    const p = object(input); const { owner, repo, base } = this.pullInput(p, { needNumber: false }); const { page, perPage } = this.pageOptions(p, Math.min(this.config.maxItems, 100), 100);
    const state = text(p.state, 'state', { max: 10 }) ?? 'open'; if (!['open', 'closed', 'all'].includes(state)) fail('state must be open, closed, or all.');
    const client = await this.readClient();
    const res = await client.request('GET', base, { query: { state, sort: 'updated', direction: 'desc', per_page: perPage, page } });
    const items = (Array.isArray(res.data) ? res.data : []).map(mapPullSummary);
    return { items, page, perPage, hasMore: hasNext(res.headers) || items.length === perPage, state };
  }

  async getPull(input) {
    const { number, base } = this.pullInput(input); const client = await this.readClient();
    const res = await client.request('GET', `${base}/${number}`);
    return { pull: mapPullDetail(res.data, this.config.maxBodyChars) };
  }

  async pullFiles(input) {
    const { number, base } = this.pullInput(input); const p = object(input); const { page, perPage } = this.pageOptions(p, 30, 100);
    const client = await this.readClient();
    const res = await client.request('GET', `${base}/${number}/files`, { query: { per_page: perPage, page } });
    const items = (Array.isArray(res.data) ? res.data : []).map((f) => {
      const patch = clip(f.patch ?? '', Math.min(this.config.maxBodyChars, 4000));
      return { filename: f.filename, status: f.status, additions: f.additions, deletions: f.deletions, changes: f.changes, sha: f.sha, previousFilename: f.previous_filename ?? null, patch: f.patch === undefined ? null : patch.text, patchTruncated: patch.clipped };
    });
    return { items, page, perPage, hasMore: hasNext(res.headers) || items.length === perPage, truncated: items.some((f) => f.patchTruncated) };
  }

  async pullCommits(input) {
    const { number, base } = this.pullInput(input); const p = object(input); const { page, perPage } = this.pageOptions(p, Math.min(this.config.maxItems, 100), 100);
    const client = await this.readClient();
    const res = await client.request('GET', `${base}/${number}/commits`, { query: { per_page: perPage, page } });
    const items = (Array.isArray(res.data) ? res.data : []).map((item) => mapCommit(item, 500));
    return { items, page, perPage, hasMore: hasNext(res.headers) || items.length === perPage, truncated: items.some((item) => item.truncated) };
  }

  async pullReviews(input) {
    const { number, base } = this.pullInput(input); const p = object(input); const { page, perPage } = this.pageOptions(p, Math.min(this.config.maxItems, 100), 100);
    const client = await this.readClient();
    const res = await client.request('GET', `${base}/${number}/reviews`, { query: { per_page: perPage, page } });
    const items = (Array.isArray(res.data) ? res.data : []).map((r) => mapReview(r, this.config.maxBodyChars));
    return { items, page, perPage, hasMore: hasNext(res.headers) || items.length === perPage, truncated: items.some((r) => r.truncated) };
  }

  async pullComments(input) {
    const { owner, repo, number } = this.pullInput(input); const p = object(input); const { page, perPage } = this.pageOptions(p, Math.min(this.config.maxItems, 100), 100);
    const client = await this.readClient();
    const res = await client.request('GET', `repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues/${number}/comments`, { query: { per_page: perPage, page } });
    const items = (Array.isArray(res.data) ? res.data : []).map((c) => mapComment(c, this.config.maxBodyChars));
    return { items, page, perPage, hasMore: hasNext(res.headers) || items.length === perPage, truncated: items.some((c) => c.truncated) };
  }

  async createPull(input) {
    const p = object(input); const { owner, repo, base } = this.pullInput(p, { needNumber: false });
    const title = text(p.title, 'title', { required: true, max: 256 });
    const body = text(p.body, 'body', { required: false, min: 0, max: 65536, trim: false }) ?? '';
    const head = text(p.head, 'head', { required: true, max: 256 }); const baseRef = text(p.base, 'base', { required: true, max: 256 });
    if (!HEAD_BRANCH_RE.test(head) || head.includes('..')) fail('head must be a branch name or owner:branch.');
    if (!BRANCH_RE.test(baseRef) || baseRef.includes('..')) fail('base must be a valid branch name.');
    const draft = boolean(p.draft, 'draft', { fallback: false });
    const client = await this.writeClient(owner, repo);
    const res = await client.request('POST', base, { body: { title, body, head, base: baseRef, draft } });
    return { pull: mapPullDetail(res.data, this.config.maxBodyChars) };
  }

  async commentPull(input) {
    const { p, owner, repo, number } = this.pullInput(input); const body = text(p.body, 'body', { required: true, min: 1, max: 65536, trim: false });
    const client = await this.writeClient(owner, repo);
    const res = await client.request('POST', `repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues/${number}/comments`, { body: { body } });
    return { comment: mapComment(res.data, this.config.maxBodyChars) };
  }

  reviewPayload(p) {
    const event = text(p.event, 'event', { max: 30 }) ?? 'COMMENT';
    if (!['COMMENT', 'APPROVE', 'REQUEST_CHANGES'].includes(event)) fail('event must be COMMENT, APPROVE, or REQUEST_CHANGES.');
    const body = text(p.body, 'body', { required: false, min: 0, max: 65536, trim: false }) ?? '';
    if (event === 'REQUEST_CHANGES' && !body.trim()) fail('A request for changes needs a review comment.');
    const commitId = text(p.commitId, 'commitId', { max: 40 });
    if (commitId !== undefined && !/^[0-9a-fA-F]{40}$/.test(commitId)) fail('commitId must be a full 40-character commit SHA.');
    return { event, body, ...(commitId ? { commit_id: commitId } : {}) };
  }

  async reviewPull(input) {
    const { p, owner, repo, base, number } = this.pullInput(input); const payload = this.reviewPayload(p);
    const client = await this.writeClient(owner, repo);
    const res = await client.request('POST', `${base}/${number}/reviews`, { body: payload });
    return { review: mapReview(res.data, this.config.maxBodyChars) };
  }

  mergePayload(p) {
    const method = text(p.mergeMethod ?? p.method, 'mergeMethod', { max: 10 }) ?? 'merge';
    if (!['merge', 'squash', 'rebase'].includes(method)) fail('mergeMethod must be merge, squash, or rebase.');
    const title = text(p.commitTitle, 'commitTitle', { max: 256 });
    const message = text(p.commitMessage, 'commitMessage', { max: 65536, min: 0, trim: false });
    const sha = text(p.sha, 'sha', { max: 40 });
    if (sha !== undefined && !/^[0-9a-fA-F]{40}$/.test(sha)) fail('sha must be a full 40-character commit SHA.');
    return { merge_method: method, ...(title ? { commit_title: title } : {}), ...(message !== undefined ? { commit_message: message } : {}), ...(sha ? { sha } : {}) };
  }

  async mergePullCore(owner, repo, number, payload) {
    const client = await this.writeClient(owner, repo);
    const res = await client.request('PUT', `repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls/${number}/merge`, { body: payload });
    return { merged: res.data?.merged === true, sha: res.data?.sha ?? null, message: clip(res.data?.message ?? '', 500).text };
  }

  async mergePull(input) {
    const { p, owner, repo, number } = this.pullInput(input); const payload = this.mergePayload(p);
    return { action: 'merge', result: await this.mergePullCore(owner, repo, number, payload) };
  }

  actionsRepo(p) {
    const { owner, repo } = slug(p.owner, p.repo);
    return { owner, repo, base: `repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/actions` };
  }

  async listWorkflows(input) {
    const p = object(input); const { owner, repo, base } = this.actionsRepo(p); const { page, perPage } = this.pageOptions(p, Math.min(this.config.maxItems, 100), 100);
    const client = await this.readClient();
    const res = await client.request('GET', `${base}/workflows`, { query: { per_page: perPage, page } });
    const items = (res.data?.workflows ?? []).slice(0, perPage).map((w) => ({ id: w.id, name: w.name, path: w.path, state: w.state, htmlUrl: w.html_url, createdAt: w.created_at ?? null, updatedAt: w.updated_at ?? null }));
    return { items, totalCount: res.data?.total_count ?? items.length, page, perPage, hasMore: hasNext(res.headers) || items.length === perPage };
  }

  async listRuns(input) {
    const p = object(input); const { owner, repo, base } = this.actionsRepo(p); const { page, perPage } = this.pageOptions(p, Math.min(this.config.maxItems, 100), 100);
    const status = text(p.status, 'status', { max: 30 }); const event = text(p.event, 'event', { max: 50 }); const branch = text(p.branch, 'branch', { max: 255 });
    const client = await this.readClient();
    const res = await client.request('GET', `${base}/runs`, { query: { per_page: perPage, page, status, event, branch } });
    const items = (res.data?.workflow_runs ?? []).slice(0, perPage).map(mapRun);
    return { items, totalCount: res.data?.total_count ?? items.length, page, perPage, hasMore: hasNext(res.headers) || items.length === perPage };
  }

  async getRun(input) {
    const p = object(input); const { owner, repo, base } = this.actionsRepo(p); const runId = integer(p.runId, 'runId', { required: true, min: 1 });
    const client = await this.readClient();
    const res = await client.request('GET', `${base}/runs/${runId}`);
    return { run: { ...mapRun(res.data), triggeringActor: mapUser(res.data?.triggering_actor), pullRequests: (res.data?.pull_requests ?? []).slice(0, 20).map((pr) => ({ number: pr.number, head: pr.head?.ref ?? null, base: pr.base?.ref ?? null })) } };
  }

  async listJobs(input) {
    const p = object(input); const { owner, repo, base } = this.actionsRepo(p); const runId = integer(p.runId, 'runId', { required: true, min: 1 }); const { page, perPage } = this.pageOptions(p, Math.min(this.config.maxItems, 100), 100);
    const client = await this.readClient();
    const res = await client.request('GET', `${base}/runs/${runId}/jobs`, { query: { per_page: perPage, page, filter: 'latest' } });
    const items = (res.data?.jobs ?? []).slice(0, perPage).map(mapJob);
    return { items, totalCount: res.data?.total_count ?? items.length, page, perPage, hasMore: hasNext(res.headers) || items.length === perPage };
  }

  async getRunLogs(input) {
    const p = object(input); const { owner, repo, base } = this.actionsRepo(p); const runId = integer(p.runId, 'runId', { required: true, min: 1 });
    const client = await this.readClient();
    const res = await client.request('GET', `${base}/runs/${runId}/logs`, { binary: true, maxBytes: 12 * 1024 * 1024 });
    let entries;
    try { entries = extractZipText(res.data, { maxEntries: 500, maxEntryBytes: 1024 * 1024, maxTotalBytes: 6 * 1024 * 1024 }); }
    catch { throw new ConsoleError('log_parse_failed', 'GitHub returned a log archive that could not be read safely. Try again or open the run on GitHub.'); }
    entries.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const limit = this.config.maxLogChars;
    const sections = [];
    let used = 0;
    let truncated = false;
    for (const entry of entries) {
      const name = entry.name.replace(/[\u0000-\u001f\u007f]/g, '?').slice(0, 200);
      const header = `${sections.length ? '\n\n' : ''}===== ${name} =====\n`;
      if (used + header.length >= limit) { truncated = true; break; }
      sections.push(header);
      used += header.length;
      const text = cleanLogs(entry.text);
      const room = Math.max(0, limit - used);
      records: {
        if (text.length > room) { sections.push(text.slice(0, room)); used += room; truncated = true; }
        else { sections.push(text); used += text.length; }
      }
      if (truncated) break;
    }
    return { runId, text: sections.join(''), files: entries.map((e) => e.name.slice(0, 200)), truncated: truncated || entries.some((e) => e.truncated), maxChars: limit };
  }

  async rerunCore(owner, repo, runId) {
    const client = await this.writeClient(owner, repo);
    await client.request('POST', `repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/actions/runs/${runId}/rerun-failed-jobs`, { body: {} });
    return { accepted: true, runId, action: 'rerun', requestedAt: new Date(this.now()).toISOString() };
  }

  async cancelCore(owner, repo, runId) {
    const client = await this.writeClient(owner, repo);
    await client.request('POST', `repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/actions/runs/${runId}/cancel`, { body: {} });
    return { accepted: true, runId, action: 'cancel', requestedAt: new Date(this.now()).toISOString() };
  }

  async rerun(input) {
    const p = object(input); const { owner, repo, base } = this.actionsRepo(p); const runId = integer(p.runId, 'runId', { required: true, min: 1 });
    await this.writeClient(owner, repo);
    const res = await (await this.readClient()).request('GET', `${base}/runs/${runId}`);
    if (res.data?.status !== 'completed') throw new ConsoleError('not_applicable', 'This run has not finished yet; only completed runs can be re-run.');
    if (res.data?.conclusion === 'success') throw new ConsoleError('not_applicable', 'This run succeeded; there are no failed jobs to re-run.');
    return { action: 'rerun', result: await this.rerunCore(owner, repo, runId) };
  }

  async cancel(input) {
    const p = object(input); const { owner, repo } = this.actionsRepo(p); const runId = integer(p.runId, 'runId', { required: true, min: 1 });
    await this.writeClient(owner, repo);
    return { action: 'cancel', result: await this.cancelCore(owner, repo, runId) };
  }

  prunePending() {
    const now = this.now();
    for (const [id, entry] of this.pending) if (entry.expiresAt <= now) this.pending.delete(id);
  }

  async prepareAction(input) {
    const p = object(input); const action = p.action;
    if (!['merge', 'rerun', 'cancel'].includes(action)) fail('Unsupported confirmation action.');
    this.prunePending();
    if (this.pending.size >= 50) throw new ConsoleError('too_many_pending', 'Too many confirmations are waiting. Try again in a few minutes.');
    let entry;
    if (action === 'merge') {
      const { owner, repo, base, number } = this.pullInput(p); const payload = this.mergePayload({ ...p, method: p.mergeMethod ?? p.method });
      const client = await this.writeClient(owner, repo);
      const res = await client.request('GET', `${base}/${number}`);
      const pr = res.data;
      if (!pr || pr.state !== 'open' || pr.merged) throw new ConsoleError('conflict', 'This pull request is closed or already merged. Refresh and try again.');
      if (!pr.head?.sha) throw new ConsoleError('conflict', 'GitHub did not provide the current head commit. Refresh and try again.');
      // Bind the confirmation to the reviewed head so new commits cannot slip into this merge.
      payload.sha = pr.head.sha;
      entry = { action, expiresAt: this.now() + 5 * 60 * 1000, args: { owner, repo, number, payload }, preview: { action: 'merge', repo: `${owner}/${repo}`, number, title: pr.title, base: pr.base?.ref ?? null, head: pr.head?.ref ?? null, headSha: pr.head.sha, mergeMethod: payload.merge_method, irreversible: false } };
    } else {
      const { owner, repo, base } = this.actionsRepo(p); const runId = integer(p.runId, 'runId', { required: true, min: 1 });
      const client = await this.writeClient(owner, repo);
      const res = await client.request('GET', `${base}/runs/${runId}`);
      const run = res.data;
      if (action === 'rerun') {
        if (run?.status !== 'completed') throw new ConsoleError('conflict', 'This workflow run has not finished yet. Refresh after it completes.');
        if (run?.conclusion === 'success') throw new ConsoleError('conflict', 'This run succeeded; there are no failed jobs to re-run.');
      } else if (run?.status === 'completed') throw new ConsoleError('conflict', 'This workflow run has already finished, so there is nothing to cancel.');
      entry = { action, expiresAt: this.now() + 5 * 60 * 1000, args: { owner, repo, runId }, preview: { action, repo: `${owner}/${repo}`, runId, name: run?.name ?? null, displayTitle: run?.display_title ?? null, runNumber: run?.run_number ?? null, branch: run?.head_branch ?? null, status: run?.status ?? null, conclusion: run?.conclusion ?? null } };
    }
    const id = this.random(); this.pending.set(id, entry);
    return { confirmationId: id, expiresAt: new Date(entry.expiresAt).toISOString(), preview: entry.preview };
  }

  async confirmAction(input) {
    const p = object(input); const id = text(p.confirmationId, 'confirmationId', { required: true, min: 16, max: 200 });
    this.prunePending();
    const entry = this.pending.get(id);
    if (!entry) throw new ConsoleError('confirmation_invalid', 'This confirmation is unknown or expired. Review the action again.');
    this.pending.delete(id);
    if (entry.action === 'merge') {
      const { owner, repo, number, payload } = entry.args;
      return { action: 'merge', preview: entry.preview, result: await this.mergePullCore(owner, repo, number, payload) };
    }
    if (entry.action === 'rerun') return { action: 'rerun', preview: entry.preview, result: await this.rerunCore(entry.args.owner, entry.args.repo, entry.args.runId) };
    return { action: 'cancel', preview: entry.preview, result: await this.cancelCore(entry.args.owner, entry.args.repo, entry.args.runId) };
  }

  async rpc(method, params) {
    if (typeof method !== 'string') fail('RPC method is required.');
    const p = object(params);
    const handlers = {
      status: () => this.status(), saveToken: () => this.saveToken(p), disconnect: () => this.disconnect(), updatePolicy: () => this.updatePolicy(p),
      listRepos: () => this.listRepos(p), repo: () => this.repo(p), branches: () => this.branches(p), contents: () => this.contents(p), file: () => this.file(p), commits: () => this.commits(p),
      // The GUI loads the selected issue with getIssue; keep the older `issue` alias for callers of the internal RPC.
      listIssues: () => this.listIssues(p), getIssue: () => this.getIssue(p), issue: () => this.getIssue(p), createIssue: () => this.createIssue(p), commentIssue: () => this.commentIssue(p), updateIssue: () => this.updateIssue(p),
      listPulls: () => this.listPulls(p), getPull: () => this.getPull(p), pullFiles: () => this.pullFiles(p), pullCommits: () => this.pullCommits(p), pullReviews: () => this.pullReviews(p), pullComments: () => this.pullComments(p), createPull: () => this.createPull(p), commentPull: () => this.commentPull(p), reviewPull: () => this.reviewPull(p),
      listWorkflows: () => this.listWorkflows(p), listRuns: () => this.listRuns(p), getRun: () => this.getRun(p), listJobs: () => this.listJobs(p), getRunLogs: () => this.getRunLogs(p),
      prepareAction: () => this.prepareAction(p), confirmAction: () => this.confirmAction(p),
    };
    if (!Object.hasOwn(handlers, method)) throw new ConsoleError('unknown_method', `Unknown GitHub Console method: ${String(method).slice(0, 60)}`);
    return handlers[method]();
  }

  async callTool(name, input) {
    const p = object(input); const action = text(p.action, 'action', { required: true, max: 30 });
    const key = `${name}:${action}`;
    if (name === 'github_status') {
      if (action !== 'get' && action !== 'status') fail('github_status supports only action "get".');
      const status = await this.status();
      return { ...status, capabilities: { writeEnabled: status.policy.writeEnabled, allowedRepos: status.policy.allowedRepos, writeGate: 'Writes require the user-enabled local switch, an allowlisted repository, and the token\'s own GitHub permissions.' } };
    }
    if (name === 'github_repo') {
      if (action === 'list') return this.listRepos(p);
      if (action === 'get') return this.repo(p);
      if (action === 'branches') return this.branches(p);
      if (action === 'contents') return this.contents(p);
      if (action === 'file') return this.file(p);
      if (action === 'commits') return this.commits(p);
    }
    if (name === 'github_issue') {
      if (action === 'list') return this.listIssues(p);
      if (action === 'get') return this.getIssue(p);
      if (action === 'create') return this.createIssue(this.toolWrite(p, ['title', 'body', 'labels', 'assignees']));
      if (action === 'comment') return this.commentIssue(this.toolWrite(p, { body: p.body ?? p.commentBody }));
      if (action === 'update') return this.updateIssue(this.toolWrite(p, ['title', 'body', 'state', 'stateReason', 'labels', 'assignees']));
    }
    if (name === 'github_pr') {
      if (action === 'list') return this.listPulls(p);
      if (action === 'get') return this.getPull(p);
      if (action === 'files') return this.pullFiles(p);
      if (action === 'commits') return this.pullCommits(p);
      if (action === 'reviews') return this.pullReviews(p);
      if (action === 'create') return this.createPull(this.toolWrite(p, ['title', 'body', 'head', 'base', 'draft']));
      if (action === 'comment') return this.commentPull(this.toolWrite(p, { body: p.body ?? p.commentBody }));
      if (action === 'review') return this.reviewPull(this.toolWrite(p, { event: p.event, body: p.body ?? p.reviewBody, commitId: p.commitId }));
      if (action === 'merge') {
        // Agent high-risk calls reach this point only after DSH's native tools/pre-execute approval.
        const args = this.toolWrite(p, ['sha', 'mergeMethod', 'commitTitle', 'commitMessage']);
        return this.mergePull(args);
      }
    }
    if (name === 'github_actions') {
      if (action === 'list_workflows') return this.listWorkflows(p);
      if (action === 'list_runs') return this.listRuns(p);
      if (action === 'get_run') return this.getRun(p);
      if (action === 'jobs') return this.listJobs(p);
      if (action === 'logs') return this.getRunLogs(p);
      if (action === 'rerun') return this.rerun(this.toolWrite(p, []));
      if (action === 'cancel') return this.cancel(this.toolWrite(p, []));
    }
    throw new ConsoleError('unknown_action', `Unsupported ${name} action: ${action}`);
  }

  // Copy only contextual fields plus the explicitly allowed payload fields/aliases.
  toolWrite(input, allowed) {
    const out = {};
    for (const key of ['owner', 'repo', 'number', 'runId', 'page', 'perPage']) if (input[key] !== undefined) out[key] = input[key];
    if (Array.isArray(allowed)) {
      for (const key of allowed) if (input[key] !== undefined) out[key] = input[key];
    } else {
      for (const [key, value] of Object.entries(allowed)) if (value !== undefined) out[key] = value;
    }
    return out;
  }
}
