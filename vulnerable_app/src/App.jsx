const { useEffect, useState } = React;
const css = `
  @keyframes float3d { 0% { transform: perspective(700px) rotateX(16deg) rotateY(0deg); } 100% { transform: perspective(700px) rotateX(16deg) rotateY(360deg); } }
  @keyframes panelFlip { from { opacity: 0; transform: perspective(1000px) rotateY(-12deg) translateY(12px); } to { opacity: 1; transform: perspective(1000px) rotateY(0deg) translateY(0); } }
  .tilt-box { transition: transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .22s ease; transform-style: preserve-3d; }
  .tilt-box:hover { box-shadow: 0 22px 44px rgba(15,23,42,.16); }
  .panel-3d { animation: panelFlip .42s cubic-bezier(.2,.8,.2,1) both; }
  .nav-item { transition: all .16s ease; cursor: pointer; }
  .nav-item:hover { transform: translateX(4px); }
`;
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

  function tiltMove(e) {
    const el = e.currentTarget, r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(950px) rotateY(${(x * 9).toFixed(2)}deg) rotateX(${(-y * 9).toFixed(2)}deg) translateZ(8px)`;
  }
  function tiltLeave(e) {
    e.currentTarget.style.transform = 'perspective(950px) rotateY(0deg) rotateX(0deg) translateZ(0px)';
  }

  useEffect(() => {
    const p = window.location.pathname, sp = new URLSearchParams(window.location.search);
    if (sp.has('q')) { setQ(sp.get('q')); setShownQ(sp.get('q')); }
    if (p === '/quick-login') setView('quick');
    fetch('/api/me').then(r => r.json()).then(d => {
      if (d.ok) {
        setUser(d.user); setPid(d.user.id);
        if (p === '/admin') openAdmin(sp.get('role') || '');
        else if (p.startsWith('/profile/')) loadProfile(Number(p.split('/')[2]) || d.user.id);
        else if (p === '/search') setView('search');
        else setView('dashboard');
      } else if (p === '/search') setView('search');
    });
  }, []);

  async function submitLogin(e, quick) {
    e.preventDefault(); setError('');
    const r = await fetch(quick ? '/api/quick-login' : '/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const d = await r.json();
    if (!d.ok) return setError(d.error || 'Login failed');
    setUser(d.user); setPid(d.user.id); setView('dashboard');
  }
  async function openAdmin(roleOverride) {
    setAdminMsg(''); setView('admin');
    const url = roleOverride ? '/api/admin?role=' + encodeURIComponent(roleOverride) : '/api/admin';
    const r = await fetch(url);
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

  const prismFaces = ['rotateY(0deg) translateZ(26px)', 'rotateY(90deg) translateZ(26px)', 'rotateY(180deg) translateZ(26px)', 'rotateY(-90deg) translateZ(26px)'];

  if (!user && view !== 'search') return (
    <div style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', background: '#0f172a', fontFamily: 'Segoe UI, system-ui, sans-serif' }}>
      <style>{css}</style>
      <div style={{ background: 'linear-gradient(145deg, #1e1b4b 0%, #0f172a 70%)', color: '#fff', padding: '48px 40px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 52, height: 52, position: 'relative', transformStyle: 'preserve-3d', animation: 'float3d 9s linear infinite' }}>
            {prismFaces.map((tf, i) => (<div key={i} style={{ position: 'absolute', width: 52, height: 52, border: '2px solid #818cf8', background: 'rgba(99,102,241,.18)', transform: tf, borderRadius: 10 }} />))}
          </div>
          <div><div style={{ fontSize: 18, fontWeight: 700 }}>NexusCorp Workspace</div><div style={{ fontSize: 12, color: '#94a3b8' }}>Internal Staff Portal</div></div>
        </div>
        <div>
          <h1 style={{ fontSize: 32, lineHeight: 1.2, marginBottom: 14 }}>Unified employee directory & operations hub.</h1>
          <p style={{ color: '#94a3b8', fontSize: 15, lineHeight: 1.6 }}>Sign in with your assigned staff account to access your profile, directory search, and role-based administrative tools.</p>
        </div>
        <div style={{ fontSize: 12, color: '#64748b' }}>Local Lab Environment - Standard Build</div>
      </div>
      <div style={{ background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <div key={view} className='tilt-box panel-3d' onMouseMove={tiltMove} onMouseLeave={tiltLeave} style={{ width: '100%', maxWidth: 410, background: '#fff', borderRadius: 18, padding: 34, boxShadow: '0 18px 40px rgba(15,23,42,.08)', border: '1px solid #e2e8f0' }}>
          <h2 style={{ margin: '0 0 6px', fontSize: 23, color: '#0f172a' }}>{view === 'quick' ? 'Quick Staff Sign-In' : 'Welcome back'}</h2>
          <p style={{ margin: '0 0 22px', color: '#64748b', fontSize: 14 }}>{view === 'quick' ? 'Enter your username for fast access' : 'Enter your credentials to continue'}</p>
          {error && <div style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', padding: '10px 12px', borderRadius: 10, marginBottom: 16, fontSize: 13 }}>{error}</div>}
          <form onSubmit={e => submitLogin(e, view === 'quick')} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <input placeholder='Username (e.g. alice)' value={username} onChange={e => setUsername(e.target.value)} required style={{ padding: '11px 14px', borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 14 }} />
            <input type='password' placeholder={view === 'quick' ? 'Password (optional)' : 'Password'} value={password} onChange={e => setPassword(e.target.value)} required={view !== 'quick'} style={{ padding: '11px 14px', borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 14 }} />
            <button type='submit' style={{ background: 'linear-gradient(135deg, #4f46e5, #2563eb)', color: '#fff', border: 'none', borderRadius: 10, padding: '12px', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>Sign In</button>
          </form>
          <div style={{ marginTop: 18, textAlign: 'center' }}><button onClick={() => { setError(''); setView(view === 'quick' ? 'login' : 'quick'); }} style={{ background: 'none', border: 'none', color: '#4f46e5', fontWeight: 600, cursor: 'pointer', fontSize: 13 }}>{view === 'quick' ? 'Use Standard Login' : 'Use Quick Login Gateway'}</button></div>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: '#f1f5f9', fontFamily: 'Segoe UI, system-ui, sans-serif', color: '#0f172a' }}>
      <style>{css}</style>
      <aside style={{ width: 255, background: '#0f172a', color: '#fff', padding: '26px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, padding: '0 10px 22px', borderBottom: '1px solid #1e293b', marginBottom: 18 }}>NexusCorp Hub</div>
          {user && <nav style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[['dashboard', 'Overview'], ['profile', 'Employee Profile'], ['admin', 'Admin Console'], ['search', 'Directory Search']].map(([k, label]) => (
              <button key={k} className='nav-item' onClick={() => k === 'profile' ? loadProfile(user.id) : (k === 'admin' ? openAdmin('') : setView(k))} style={{ textAlign: 'left', padding: '11px 14px', borderRadius: 10, border: 'none', fontWeight: 600, fontSize: 14, background: view === k ? '#4f46e5' : 'transparent', color: view === k ? '#fff' : '#94a3b8' }}>{label}</button>
            ))}
          </nav>}
        </div>
        {user && <div style={{ background: '#1e293b', borderRadius: 12, padding: 14 }}>
          <div style={{ fontSize: 11, color: '#818cf8', fontWeight: 700 }}>LOGGED_IN_MARKER</div>
          <div style={{ fontWeight: 700, fontSize: 14, marginTop: 4 }}>{user.username}</div>
          <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 12 }}>Role: {user.role}</div>
          <button onClick={logout} style={{ width: '100%', padding: '8px', borderRadius: 8, border: 'none', background: '#ef4444', color: '#fff', fontWeight: 600, cursor: 'pointer' }}>Sign Out</button>
        </div>}
      </aside>
      <main style={{ flex: 1, padding: '34px 40px' }}>
        <div key={view} className='panel-3d' style={{ maxWidth: 820 }}>
          {view === 'dashboard' && <div className='tilt-box' onMouseMove={tiltMove} onMouseLeave={tiltLeave} style={{ background: '#fff', padding: 28, borderRadius: 16, border: '1px solid #e2e8f0' }}><h2 style={{ marginTop: 0 }}>Welcome to the employee portal dashboard.</h2><p style={{ color: '#475569', marginBottom: 0 }}>Select any module from the left navigation menu to manage your staff profile, search colleagues, or access administrative controls.</p></div>}
          {view === 'admin' && <div className='tilt-box' onMouseMove={tiltMove} onMouseLeave={tiltLeave} style={{ background: '#fff', padding: 28, borderRadius: 16, border: '1px solid #e2e8f0' }}><h2 style={{ marginTop: 0 }}>Admin Panel</h2><p style={{ fontSize: 15, fontWeight: 600, color: adminMsg.includes('403') ? '#b91c1c' : '#047857' }}>{adminMsg}</p></div>}
          {view === 'profile' && profile && <div className='tilt-box' onMouseMove={tiltMove} onMouseLeave={tiltLeave} style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)', color: '#fff', padding: 30, borderRadius: 18, maxWidth: 480, boxShadow: '0 20px 40px rgba(15,23,42,.2)' }}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}><span style={{ fontSize: 12, letterSpacing: 1.2, color: '#818cf8', fontWeight: 700 }}>STAFF ID CARD</span><div style={{ display: 'flex', gap: 6 }}>{[1,2,3].map(n => (<button key={n} onClick={() => loadProfile(n)} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #334155', background: Number(pid) === n ? '#4f46e5' : '#1e293b', color: '#fff', cursor: 'pointer', fontWeight: 600 }}>#{n}</button>))}<input type='number' value={pid} onChange={e => loadProfile(e.target.value)} style={{ width: 52, padding: '4px 6px', borderRadius: 6, border: '1px solid #334155', background: '#0f172a', color: '#fff' }} /></div></div><h2 style={{ margin: '0 0 6px', fontSize: 22 }}>{profile.display_name}</h2><div style={{ color: '#94a3b8', fontSize: 14, marginBottom: 14 }}>{profile.email}</div><span style={{ background: 'rgba(129,140,248,.2)', color: '#c7d2fe', padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>Role: {profile.role}</span></div>}
          {view === 'search' && <div className='tilt-box' onMouseMove={tiltMove} onMouseLeave={tiltLeave} style={{ background: '#fff', padding: 28, borderRadius: 16, border: '1px solid #e2e8f0' }}><h2 style={{ marginTop: 0 }}>Directory Search</h2><form onSubmit={e => { e.preventDefault(); setShownQ(q); window.history.replaceState({}, '', '/search?q=' + encodeURIComponent(q)); }} style={{ display: 'flex', gap: 10, marginBottom: 16 }}><input value={q} onChange={e => setQ(e.target.value)} placeholder='Search employee name or keyword...' style={{ flex: 1, padding: '10px 14px', borderRadius: 10, border: '1px solid #cbd5e1' }} /><button type='submit' style={{ background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 20px', fontWeight: 600, cursor: 'pointer' }}>Search</button></form><p style={{ marginBottom: 0 }}>Results for: <span dangerouslySetInnerHTML={{ __html: shownQ }} /></p></div>}
        </div>
      </main>
    </div>
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
