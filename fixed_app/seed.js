const fs = require('fs'), path = require('path'), crypto = require('crypto'), { DatabaseSync } = require('node:sqlite');
const dbPath = path.join(__dirname, 'users.db');
if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
const db = new DatabaseSync(dbPath);
db.exec('CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL, display_name TEXT NOT NULL, email TEXT NOT NULL)');
function hashPw(pw) { const s = crypto.randomBytes(16).toString('hex'); return s + ':' + crypto.scryptSync(pw, s, 64).toString('hex'); }
const ins = db.prepare('INSERT INTO users (username, password, role, display_name, email) VALUES (?, ?, ?, ?, ?)');
ins.run('alice', hashPw('alice123'), 'user', 'Alice Rehman (MARKER_ALICE)', 'alice@org.local');
ins.run('bob', hashPw('bob123'), 'user', 'Bob Tariq (MARKER_BOB)', 'bob@org.local');
ins.run('admin', hashPw('admin123'), 'admin', 'System Admin (MARKER_ADMIN)', 'admin@org.local');
db.close();
console.log('Seeded fixed_app/users.db successfully.');
