const { useEffect, useState } = React;
function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [adminMsg, setAdminMsg] = useState('');
  const [pid, setPid] = useState(1);
  const [profile, setProfile] = useState(null);
  const [q, setQ] = useState('');
  const [shownQ, setShownQ] = useState('');
  useEffect(() => {
    const p = window.location.pathname, sp = new URLSearchParams(window.location.search);
    if (sp.has('q')) { setQ(sp.get('q')); setShownQ(sp.get('q')); }
    if (p === '/quick-login') setView('quick');
    fetch('/api/me').then(r => r.json()).then(d => {
      if (d.ok) {
        setUser(d.user); setPid(d.user.id);
        if (p === '/admin') openAdmin();
        else if (p.startsWith('/profile/')) loadProfile(Number(p.split('/')[2]) || d.user.id);
        else if (p === '/search') setView('search');
        else setView('dashboard');
      } else if (p === '/search') setView('search');
    });
  }, []);
  async function submitLogin(e, quick) {
    e.preventDefault(); setError('');
    const r = await fetch(quick ? '/api/quick-login' : '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
    const d = await r.json();
    if (!d.ok) return setError(d.error || 'Login failed');
    setUser(d.user); setPid(d.user.id); setView('dashboard');
  }
  async function openAdmin() {
    setAdminMsg(''); setView('admin');
    const role = new URLSearchParams(window.location.search).get('role');
    const r = await fetch(role ? '/api/admin?role=' + encodeURIComponent(role) : '/api/admin');
    const d = await r.json();
    setAdminMsg(d.ok ? d.marker + ' - ' + d.message : '403 Forbidden: ' + d.error);
  }
  async function loadProfile(id) {
    setView('profile'); setPid(id);
    const r = await fetch('/api/profile/' + id);
    const d = await r.json();
    setProfile(d.ok ? d.profile : { display_name: d.error, email: '-', role: '-' });
  }
  async function logout() { await fetch('/api/logout', { method: 'POST' }); setUser(null); setView('login'); }
  const box = { fontFamily: 'Arial, sans-serif', maxWidth: 700, margin: '2rem auto', padding: 20, border: '1px solid #ccc', borderRadius: 8 };
  if (!user && view !== 'search') return (
    <div style={box}>
      <h2>Employee Portal ({view === 'quick' ? 'Quick Login' : 'Standard Login'})</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <form onSubmit={e => submitLogin(e, view === 'quick')}>
        <input placeholder='Username' value={username} onChange={e => setUsername(e.target.value)} required style={{ marginRight: 8, padding: 6 }} />
        <input type='password' placeholder={view === 'quick' ? 'Password (optional)' : 'Password'} value={password} onChange={e => setPassword(e.target.value)} required={view !== 'quick'} style={{ marginRight: 8, padding: 6 }} />
        <button type='submit'>Sign In</button>
      </form>
      <p><button onClick={() => { setError(''); setView(view === 'quick' ? 'login' : 'quick'); }}>{view === 'quick' ? 'Back to Standard Login' : 'Switch to Quick Login'}</button></p>
    </div>
  );
  return (
    <div style={box}>
      <h2>Employee Portal (React)</h2>
      {user && <p><strong>LOGGED_IN_MARKER</strong> | User: <strong>{user.username}</strong> | Role: <strong>{user.role}</strong></p>}
      {user && <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button onClick={() => setView('dashboard')}>Dashboard</button>
        <button onClick={() => loadProfile(user.id)}>My Profile</button>
        <button onClick={openAdmin}>Admin Panel</button>
        <button onClick={() => setView('search')}>Search</button>
        <button onClick={logout}>Logout</button>
      </div>}
      {view === 'dashboard' && <p>Welcome to the employee portal dashboard.</p>}
      {view === 'admin' && <div><h3>Admin Panel</h3><p>{adminMsg}</p></div>}
      {view === 'profile' && profile && <div><h3>Profile #{pid}</h3><input type='number' value={pid} onChange={e => loadProfile(e.target.value)} style={{ width: 60 }} /><p>Name: {profile.display_name}</p><p>Email: {profile.email}</p><p>Role: {profile.role}</p></div>}
      {view === 'search' && <div><h3>Directory Search</h3><form onSubmit={e => { e.preventDefault(); setShownQ(q); window.history.replaceState({}, '', '/search?q=' + encodeURIComponent(q)); }}><input value={q} onChange={e => setQ(e.target.value)} placeholder='Search...' /><button type='submit'>Search</button></form><p>Results for: <span dangerouslySetInnerHTML={{ __html: shownQ }} /></p></div>}
    </div>
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
