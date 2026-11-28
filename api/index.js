const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cookieParser = require('cookie-parser');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.resolve(__dirname, '..');
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

function hashPw(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = crypto.scryptSync(pw, salt, 64).toString('hex');
  return `${salt}:${key}`;
}

function verifyPw(pw, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 2) return false;
  const derived = crypto.scryptSync(pw, parts[0], 64);
  const orig = Buffer.from(parts[1], 'hex');
  return derived.length === orig.length && crypto.timingSafeEqual(derived, orig);
}

function initDb(folderName, useHashes) {
  const tmpDir = require('os').tmpdir();
  const dest = path.join(tmpDir, `${folderName}_users.db`);
  const src = path.join(ROOT, folderName, 'users.db');
  if (!fs.existsSync(dest) && fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
  }
  const db = new DatabaseSync(dest);
  db.exec(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    role TEXT,
    display_name TEXT,
    email TEXT
  )`);
  const count = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (count === 0) {
    const ins = db.prepare('INSERT INTO users (username, password, role, display_name, email) VALUES (?, ?, ?, ?, ?)');
    ins.run('alice', useHashes ? hashPw('alice123') : 'alice123', 'user', 'Alice Vance (MARKER_ALICE)', 'alice@nexuscorp.local');
    ins.run('bob', useHashes ? hashPw('bob123') : 'bob123', 'user', 'Bob Mercer (MARKER_BOB)', 'bob@nexuscorp.local');
    ins.run('admin', useHashes ? hashPw('admin123') : 'admin123', 'admin', 'System Admin (MARKER_ADMIN)', 'admin@nexuscorp.local');
  }
  return db;
}

const vulnDb = initDb('vulnerable_app', false);
const fixedDb = initDb('fixed_app', true);

function sendWithNav(res, htmlPath, activeMode) {
  let html = fs.readFileSync(htmlPath, 'utf8');
  if (true) {
    html = html.replace(/(src|href)=(["'])(?:\.\/|\/)?src\//gi, `$1=$2/${activeMode}/src/`);
  }
  if (true) {
    html = html.replace(/<body([^>]*)>/i, '<body$1><script>if(location.pathname==="/vulnerable"||location.pathname==="/fixed"){history.replaceState(null,"","/");}</script>');
  }
  const bar = `
  <div id="portfolio-nav" style="position:sticky;top:0;z-index:99999;background:#0f172a;color:#f8fafc;padding:8px 16px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;font-family:system-ui,sans-serif;font-size:13px;border-bottom:1px solid #334155;">
    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;"><span style="font-weight:700;">Web Security Assessment &amp; Remediation Lab</span><span style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;padding:3px 9px;border-radius:999px;font-size:12px;">Demo Logins: <strong style="color:#f8fafc;">alice / alice123</strong> · <strong style="color:#f8fafc;">bob / bob123</strong> · <strong style="color:#f8fafc;">admin / admin123</strong></span></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      <a href="/" style="padding:4px 10px;border-radius:6px;text-decoration:none;color:#fff;background:${activeMode === 'pentest' ? '#2563eb' : '#1e293b'};">1. Verification Suite</a>
      <a href="/vulnerable" style="padding:4px 10px;border-radius:6px;text-decoration:none;color:#fff;background:${activeMode === 'vulnerable' ? '#dc2626' : '#1e293b'};">2. Vulnerable Portal</a>
      <a href="/fixed" style="padding:4px 10px;border-radius:6px;text-decoration:none;color:#fff;background:${activeMode === 'fixed' ? '#16a34a' : '#1e293b'};">3. Hardened Portal</a>
    </div>
  </div>`;
  html = html.replace(/<body([^>]*)>/i, `<body$1>${bar}`);
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
}

// --- 1. VULNERABLE APP ROUTER ---
const vulnApp = express.Router();
const vulnSessions = new Map();
const getVulnUser = (req) => vulnSessions.get(req.cookies.v_sid) || null;

vulnApp.post('/api/login', (req, res) => {
  const { username = '', password = '' } = req.body;
  try {
    const q = "SELECT * FROM users WHERE username = '" + username + "' AND password = '" + password + "'";
    const row = vulnDb.prepare(q).get();
    if (!row) return res.status(401).json({ ok: false, error: 'Invalid credentials' });
    const sid = crypto.randomBytes(16).toString('hex');
    vulnSessions.set(sid, { id: row.id, username: row.username, role: row.role });
    res.cookie('v_sid', sid, { path: '/' });
    res.json({ ok: true, marker: 'LOGGED_IN_MARKER', user: vulnSessions.get(sid) });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e) });
  }
});

vulnApp.post('/api/quick-login', (req, res) => {
  const row = vulnDb.prepare('SELECT * FROM users WHERE username = ?').get((req.body.username || '').trim());
  if (!row) return res.status(401).json({ ok: false, error: 'Unknown username' });
  const sid = crypto.randomBytes(16).toString('hex');
  vulnSessions.set(sid, { id: row.id, username: row.username, role: row.role });
  res.cookie('v_sid', sid, { path: '/' });
  res.json({ ok: true, marker: 'LOGGED_IN_MARKER', user: vulnSessions.get(sid) });
});

vulnApp.get('/api/me', (req, res) => {
  const u = getVulnUser(req);
  u ? res.json({ ok: true, marker: 'LOGGED_IN_MARKER', user: u }) : res.status(401).json({ ok: false });
});

vulnApp.get('/api/admin', (req, res) => {
  const u = getVulnUser(req);
  if (!u) return res.status(401).json({ ok: false, error: 'Login required' });
  if ((req.query.role || u.role) !== 'admin') return res.status(403).json({ ok: false, error: 'Admin only' });
  res.json({ ok: true, marker: 'ADMIN_PANEL_MARKER', message: 'Welcome admin ' + u.username });
});

vulnApp.get('/api/profile/:id', (req, res) => {
  if (!getVulnUser(req)) return res.status(401).json({ ok: false, error: 'Login required' });
  const p = vulnDb.prepare('SELECT id, username, role, display_name, email FROM users WHERE id = ?').get(Number(req.params.id));
  p ? res.json({ ok: true, profile: p }) : res.status(404).json({ ok: false, error: 'Not found' });
});

vulnApp.post('/api/logout', (req, res) => {
  vulnSessions.delete(req.cookies.v_sid);
  res.clearCookie('v_sid', { path: '/' });
  res.json({ ok: true });
});

vulnApp.use('/src', express.static(path.join(ROOT, 'vulnerable_app', 'src')));
vulnApp.use((req, res) => sendWithNav(res, path.join(ROOT, 'vulnerable_app', 'index.html'), 'vulnerable'));

// --- 2. FIXED APP ROUTER ---
const fixedApp = express.Router();
const fixedSessions = new Map();
const getFixedUser = (req) => fixedSessions.get(req.cookies.f_sid) || null;

function handleFixedAuth(req, res) {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  const row = fixedDb.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!row || !verifyPw(password, row.password)) return res.status(401).json({ ok: false, error: 'Invalid credentials' });
  const sid = crypto.randomBytes(16).toString('hex');
  fixedSessions.set(sid, { id: row.id, username: row.username, role: row.role });
  res.cookie('f_sid', sid, { httpOnly: true, sameSite: 'lax', path: '/' });
  res.json({ ok: true, marker: 'LOGGED_IN_MARKER', user: fixedSessions.get(sid) });
}

fixedApp.post('/api/login', handleFixedAuth);
fixedApp.post('/api/quick-login', handleFixedAuth);

fixedApp.get('/api/me', (req, res) => {
  const u = getFixedUser(req);
  u ? res.json({ ok: true, marker: 'LOGGED_IN_MARKER', user: u }) : res.status(401).json({ ok: false });
});

fixedApp.get('/api/admin', (req, res) => {
  const u = getFixedUser(req);
  if (!u) return res.status(401).json({ ok: false, error: 'Login required' });
  if (u.role !== 'admin') return res.status(403).json({ ok: false, error: 'Forbidden: admin only' });
  res.json({ ok: true, marker: 'ADMIN_PANEL_MARKER', message: 'Welcome admin ' + u.username });
});

fixedApp.get('/api/profile/:id', (req, res) => {
  const u = getFixedUser(req);
  const targetId = Number(req.params.id);
  if (!u) return res.status(401).json({ ok: false, error: 'Login required' });
  if (u.id !== targetId && u.role !== 'admin') return res.status(403).json({ ok: false, error: 'Forbidden: not your profile' });
  const p = fixedDb.prepare('SELECT id, username, role, display_name, email FROM users WHERE id = ?').get(targetId);
  p ? res.json({ ok: true, profile: p }) : res.status(404).json({ ok: false, error: 'Not found' });
});

fixedApp.post('/api/logout', (req, res) => {
  fixedSessions.delete(req.cookies.f_sid);
  res.clearCookie('f_sid', { path: '/' });
  res.json({ ok: true });
});

const fixedSrcDir = fs.existsSync(path.join(ROOT, 'fixed_app', 'src'))
  ? path.join(ROOT, 'fixed_app', 'src')
  : path.join(ROOT, 'vulnerable_app', 'src');
const fixedHtmlPath = fs.existsSync(path.join(ROOT, 'fixed_app', 'index.html'))
  ? path.join(ROOT, 'fixed_app', 'index.html')
  : path.join(ROOT, 'vulnerable_app', 'index.html');

fixedApp.use('/src', express.static(fixedSrcDir));
fixedApp.use((req, res) => sendWithNav(res, fixedHtmlPath, 'fixed'));

// --- 3. PENTEST TOOL ROUTER ---
const pentestApp = express.Router();
const LOGS = [];
const getCookie = (res) => (res.headers.get('set-cookie') || '').split(';')[0];

function getBaseUrl(req) {
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  return `${proto}://${req.get('host')}`;
}

async function executeTest(tid, phase, inp, baseUrl) {
  const time = new Date().toLocaleTimeString();
  const isAfter = String(phase || '').toLowerCase().includes('after');
  const TARGET = `${baseUrl}${isAfter ? '/fixed' : '/vulnerable'}`;
  try {
    if (tid === 'V1') {
      const bad = await fetch(TARGET + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'alice', password: 'wrong_password' }), signal: AbortSignal.timeout(4000) });
      if (bad.status === 200) return { phase, id: 'V1', route: '/api/login', time, expected: 'Reject invalid and injected logins', observed: 'Normal invalid login unexpectedly succeeded', status: 'INCONCLUSIVE/ERROR', evidence: 'HTTP 200 on wrong password' };
      const inj = await fetch(TARGET + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: inp.v1, password: 'invalid' }), signal: AbortSignal.timeout(4000) });
      const me = await fetch(TARGET + '/api/me', { headers: { Cookie: getCookie(inj) }, signal: AbortSignal.timeout(4000) });
      const txt = await me.text();
      const vuln = me.status === 200 && txt.includes('LOGGED_IN_MARKER');
      return { phase, id: 'V1', route: '/api/login', time, expected: 'Parameterized query rejects injected SQL', observed: vuln ? 'SQLi bypassed login; session granted' : 'Injected input rejected (HTTP ' + me.status + ')', status: vuln ? 'VULNERABLE' : 'NOT VULNERABLE', evidence: txt.slice(0, 130) };
    }
    if (tid === 'V2') {
      const r = await fetch(TARGET + '/api/quick-login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: inp.v2, password: '' }), signal: AbortSignal.timeout(4000) });
      const me = await fetch(TARGET + '/api/me', { headers: { Cookie: getCookie(r) }, signal: AbortSignal.timeout(4000) });
      const txt = await me.text();
      const vuln = me.status === 200 && txt.includes('LOGGED_IN_MARKER');
      return { phase, id: 'V2', route: '/api/quick-login', time, expected: 'Blank password must be rejected', observed: vuln ? 'Session granted for ' + inp.v2 + ' without password' : 'Blank password rejected (HTTP ' + me.status + ')', status: vuln ? 'VULNERABLE' : 'NOT VULNERABLE', evidence: txt.slice(0, 130) };
    }
    if (tid === 'V3') {
      const lg = await fetch(TARGET + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'alice', password: 'alice123' }), signal: AbortSignal.timeout(4000) });
      const sid = getCookie(lg);
      const norm = await fetch(TARGET + '/api/admin', { headers: { Cookie: sid }, signal: AbortSignal.timeout(4000) });
      const esc = await fetch(TARGET + '/api/admin?role=' + encodeURIComponent(inp.v3), { headers: { Cookie: sid }, signal: AbortSignal.timeout(4000) });
      const txt = await esc.text();
      const vuln = norm.status === 403 && esc.status === 200 && txt.includes('ADMIN_PANEL_MARKER');
      return { phase, id: 'V3', route: '/api/admin', time, expected: '403 Forbidden regardless of URL role param', observed: vuln ? 'Normal=403, role=' + inp.v3 + ' exposed ADMIN_PANEL_MARKER' : 'Normal=' + norm.status + ', role=' + inp.v3 + ' -> HTTP ' + esc.status, status: vuln ? 'VULNERABLE' : 'NOT VULNERABLE', evidence: txt.slice(0, 130) };
    }
    if (tid === 'V4') {
      const lg = await fetch(TARGET + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'alice', password: 'alice123' }), signal: AbortSignal.timeout(4000) });
      const sid = getCookie(lg);
      const own = await fetch(TARGET + '/api/profile/1', { headers: { Cookie: sid }, signal: AbortSignal.timeout(4000) });
      const other = await fetch(TARGET + '/api/profile/' + encodeURIComponent(inp.v4), { headers: { Cookie: sid }, signal: AbortSignal.timeout(4000) });
      const txt = await other.text();
      const vuln = own.status === 200 && other.status === 200 && (txt.includes('MARKER_BOB') || txt.includes('MARKER_ADMIN'));
      return { phase, id: 'V4', route: '/api/profile/' + inp.v4, time, expected: '403 Forbidden on another user profile', observed: vuln ? 'Own(1)=200, Target(' + inp.v4 + ')=200 leaked user marker' : 'Own(1)=' + own.status + ', Target(' + inp.v4 + ')=' + other.status, status: vuln ? 'VULNERABLE' : 'NOT VULNERABLE', evidence: txt.slice(0, 130) };
    }
    if (tid === 'V5') {
      const pg = await fetch(TARGET + '/search?q=' + encodeURIComponent(inp.v5), { signal: AbortSignal.timeout(4000) });
      const src = await fetch(TARGET + '/src/App.jsx', { signal: AbortSignal.timeout(4000) });
      const code = await src.text();
      const vuln = pg.status === 200 && code.includes('dangerouslySetInnerHTML');
      return { phase, id: 'V5', route: '/search?q=', time, expected: 'React JSX escapes output without dangerouslySetInnerHTML', observed: vuln ? 'Raw HTML sink active (confirm marker in browser)' : 'Output safely HTML-escaped by JSX', status: vuln ? 'VULNERABLE' : 'NOT VULNERABLE', evidence: vuln ? 'Sink: dangerouslySetInnerHTML={{ __html: shownQ }}' : 'Safe JSX text rendering: {shownQ}' };
    }
  } catch (err) {
    return { phase, id: tid, route: '-', time, expected: 'Target reachable', observed: String(err), status: 'INCONCLUSIVE/ERROR', evidence: 'Target request failed' };
  }
}

pentestApp.get('/api/results', (req, res) => res.json({ target: `${getBaseUrl(req)} (Auto: /vulnerable & /fixed)`, logs: LOGS }));
pentestApp.post('/api/run', async (req, res) => {
  const { tid, phase, inputs } = req.body;
  const baseUrl = getBaseUrl(req);
  const list = tid === 'ALL' ? ['V1', 'V2', 'V3', 'V4', 'V5'] : [tid];
  for (const id of list) LOGS.push(await executeTest(id, phase, inputs, baseUrl));
  res.json({ logs: LOGS });
});
pentestApp.post('/api/clear', (req, res) => { LOGS.length = 0; res.json({ logs: LOGS }); });
pentestApp.get('/export/json', (req, res) => { res.setHeader('Content-Disposition', 'attachment; filename=security_report.json'); res.json(LOGS); });
pentestApp.get('/export/csv', (req, res) => {
  const hdr = 'phase,id,route,time,expected,observed,status,evidence';
  const rows = LOGS.map(r => [r.phase, r.id, r.route, r.time, r.expected, r.observed, r.status, r.evidence].map(v => JSON.stringify(String(v))).join(','));
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=security_report.csv');
  res.send([hdr, ...rows].join('\n'));
});
pentestApp.use('/src', express.static(path.join(ROOT, 'pentest_tool', 'src')));
pentestApp.use((req, res) => sendWithNav(res, path.join(ROOT, 'pentest_tool', 'index.html'), 'pentest'));

// --- UNIFIED DISPATCHER ---
app.use('/vendor', express.static(path.join(ROOT, 'node_modules')));
app.use('/vendor', express.static(path.join(ROOT, 'vulnerable_app', 'node_modules')));
app.use('/vendor', express.static(path.join(ROOT, 'pentest_tool', 'node_modules')));

app.use('/vendor', (req, res) => res.status(404).send('Not found'));

app.use('/pentest', pentestApp);
app.use('/vulnerable', (req, res, next) => {
  res.cookie('portal_ctx', 'vulnerable', { path: '/' });
  vulnApp(req, res, next);
});

app.use('/fixed', (req, res, next) => {
  res.cookie('portal_ctx', 'fixed', { path: '/' });
  fixedApp(req, res, next);
});

app.use((req, res, next) => {
  if (req.path === '/') {
    res.cookie('portal_ctx', 'pentest', { path: '/' });
    return pentestApp(req, res, next);
  }
  const ref = req.get('referer') || '';
  if (ref.includes('/vulnerable') || req.cookies.portal_ctx === 'vulnerable') {
    return vulnApp(req, res, next);
  }
  if (ref.includes('/fixed') || req.cookies.portal_ctx === 'fixed') {
    return fixedApp(req, res, next);
  }
  return pentestApp(req, res, next);
});

if (require.main === module) {
  app.listen(5000, () => console.log('Unified Portfolio App running on http://localhost:5000'));
}

module.exports = app;