const path = require('path'), crypto = require('crypto'), express = require('express'), cookieParser = require('cookie-parser'), { DatabaseSync } = require('node:sqlite');
const app = express(), db = new DatabaseSync(path.join(__dirname, 'users.db')), sessions = new Map();
app.use(express.json()); app.use(express.urlencoded({ extended: true })); app.use(cookieParser());
const getUser = (req) => sessions.get(req.cookies.sid) || null;
function verifyPw(pw, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 2) return false;
  const derived = crypto.scryptSync(pw, parts[0], 64), orig = Buffer.from(parts[1], 'hex');
  return derived.length === orig.length && crypto.timingSafeEqual(derived, orig);
}
function handleAuth(req, res) {
  const username = String(req.body.username || '').trim(), password = String(req.body.password || '');
  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!row || !verifyPw(password, row.password)) return res.status(401).json({ ok: false, error: 'Invalid credentials' });
  const sid = crypto.randomBytes(16).toString('hex');
  sessions.set(sid, { id: row.id, username: row.username, role: row.role });
  res.cookie('sid', sid, { httpOnly: true, sameSite: 'lax' });
  res.json({ ok: true, marker: 'LOGGED_IN_MARKER', user: sessions.get(sid) });
}
app.post('/api/login', handleAuth);
app.post('/api/quick-login', handleAuth);
app.get('/api/me', (req, res) => { const u = getUser(req); u ? res.json({ ok: true, marker: 'LOGGED_IN_MARKER', user: u }) : res.status(401).json({ ok: false }); });
app.get('/api/admin', (req, res) => {
  const u = getUser(req);
  if (!u) return res.status(401).json({ ok: false, error: 'Login required' });
  if (u.role !== 'admin') return res.status(403).json({ ok: false, error: 'Forbidden: admin only' });
  res.json({ ok: true, marker: 'ADMIN_PANEL_MARKER', message: 'Welcome admin ' + u.username });
});
app.get('/api/profile/:id', (req, res) => {
  const u = getUser(req), targetId = Number(req.params.id);
  if (!u) return res.status(401).json({ ok: false, error: 'Login required' });
  if (u.id !== targetId && u.role !== 'admin') return res.status(403).json({ ok: false, error: 'Forbidden: not your profile' });
  const p = db.prepare('SELECT id, username, role, display_name, email FROM users WHERE id = ?').get(targetId);
  p ? res.json({ ok: true, profile: p }) : res.status(404).json({ ok: false, error: 'Not found' });
});
app.post('/api/logout', (req, res) => { sessions.delete(req.cookies.sid); res.clearCookie('sid'); res.json({ ok: true }); });
app.use('/vendor', express.static(path.join(__dirname, 'node_modules')));
app.use('/src', express.static(path.join(__dirname, 'src')));
app.use((req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.listen(5000, '127.0.0.1', () => console.log('Fixed Secure Portal running on http://127.0.0.1:5000'));
