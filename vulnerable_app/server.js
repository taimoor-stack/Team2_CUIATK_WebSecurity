const path = require('path'), crypto = require('crypto'), express = require('express'), cookieParser = require('cookie-parser'), { DatabaseSync } = require('node:sqlite');
const app = express(), db = new DatabaseSync(path.join(__dirname, 'users.db')), sessions = new Map();
app.use(express.json()); app.use(express.urlencoded({ extended: true })); app.use(cookieParser());
const getUser = (req) => sessions.get(req.cookies.sid) || null;
app.post('/api/login', (req, res) => {
  const { username = '', password = '' } = req.body;
  try {
    const q = 'SELECT * FROM users WHERE username = ' + String.fromCharCode(39) + username + String.fromCharCode(39) + ' AND password = ' + String.fromCharCode(39) + password + String.fromCharCode(39);
    const row = db.prepare(q).get();
    if (!row) return res.status(401).json({ ok: false, error: 'Invalid credentials' });
    const sid = crypto.randomBytes(16).toString('hex');
    sessions.set(sid, { id: row.id, username: row.username, role: row.role });
    res.cookie('sid', sid);
    res.json({ ok: true, marker: 'LOGGED_IN_MARKER', user: sessions.get(sid) });
  } catch (e) { res.status(500).json({ ok: false, error: String(e) }); }
});
app.post('/api/quick-login', (req, res) => {
  const row = db.prepare('SELECT * FROM users WHERE username = ?').get((req.body.username || '').trim());
  if (!row) return res.status(401).json({ ok: false, error: 'Unknown username' });
  const sid = crypto.randomBytes(16).toString('hex');
  sessions.set(sid, { id: row.id, username: row.username, role: row.role });
  res.cookie('sid', sid);
  res.json({ ok: true, marker: 'LOGGED_IN_MARKER', user: sessions.get(sid) });
});
app.get('/api/me', (req, res) => { const u = getUser(req); u ? res.json({ ok: true, marker: 'LOGGED_IN_MARKER', user: u }) : res.status(401).json({ ok: false }); });
app.get('/api/admin', (req, res) => {
  const u = getUser(req);
  if (!u) return res.status(401).json({ ok: false, error: 'Login required' });
  if ((req.query.role || u.role) !== 'admin') return res.status(403).json({ ok: false, error: 'Admin only' });
  res.json({ ok: true, marker: 'ADMIN_PANEL_MARKER', message: 'Welcome admin ' + u.username });
});
app.get('/api/profile/:id', (req, res) => {
  if (!getUser(req)) return res.status(401).json({ ok: false, error: 'Login required' });
  const p = db.prepare('SELECT id, username, role, display_name, email FROM users WHERE id = ?').get(Number(req.params.id));
  p ? res.json({ ok: true, profile: p }) : res.status(404).json({ ok: false, error: 'Not found' });
});
app.post('/api/logout', (req, res) => { sessions.delete(req.cookies.sid); res.clearCookie('sid'); res.json({ ok: true }); });
app.use('/vendor', express.static(path.join(__dirname, 'node_modules')));
app.use('/src', express.static(path.join(__dirname, 'src')));
app.use((req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.listen(5000, '127.0.0.1', () => console.log('Vulnerable Portal running on http://127.0.0.1:5000'));
