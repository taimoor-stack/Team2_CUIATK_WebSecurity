const { useEffect, useState } = React;
const css = `
  @keyframes viewFade {
    from { opacity: 0; transform: perspective(900px) rotateX(-4deg) translateY(8px); }
    to { opacity: 1; transform: perspective(900px) rotateX(0deg) translateY(0); }
  }
  @keyframes badgeSpin {
    0% { transform: perspective(500px) rotateY(0deg) rotateX(10deg); }
    100% { transform: perspective(500px) rotateY(360deg) rotateX(10deg); }
  }
  .dot-bg {
    background-color: #fafafa;
    background-image: radial-gradient(#d4d4d8 1px, transparent 1px);
    background-size: 20px 20px;
  }
  .card-3d {
    transition: transform .2s cubic-bezier(.2,.8,.2,1), box-shadow .2s ease;
    transform-style: preserve-3d;
    will-change: transform;
  }
  .card-3d:hover {
    box-shadow: 0 14px 30px -8px rgba(24, 24, 27, 0.12), 0 4px 10px -4px rgba(24, 24, 27, 0.06);
  }
  .view-anim { animation: viewFade .28s cubic-bezier(.2,.8,.2,1) both; }
  .ui-btn { transition: all .15s ease; cursor: pointer; }
  .ui-btn:hover { transform: translateY(-1px); }
  .ui-btn:active { transform: translateY(0); }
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
  const [dashQ, setDashQ] = useState('');

  function tiltOn(e, deg = 6) {
    const el = e.currentTarget, r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${(x * deg).toFixed(2)}deg) rotateX(${(-y * deg).toFixed(2)}deg) translateZ(4px)`;
  }
  function tiltOff(e) {
    e.currentTarget.style.transform = 'perspective(900px) rotateY(0deg) rotateX(0deg) translateZ(0px)';
  }

  useEffect(() => {
    const p = window.location.pathname, sp = new URLSearchParams(window.location.search);
    if (sp.has('q')) { setQ(sp.get('q')); setShownQ(sp.get('q')); }
    if (p === '/quick-login') setView('quick');
    fetch('/api/me').then(r => r.json()).then(d => {
      if (d.ok) {
        setUser(d.user);
        setPid(d.user.id);
        if (p === '/admin') openAdmin();
        else if (p.startsWith('/profile/')) loadProfile(Number(p.split('/')[2]) || d.user.id);
        else if (p === '/search') setView('search');
        else setView('dashboard');
      } else if (p === '/search') {
        setView('search');
      }
    });
  }, []);

  async function submitLogin(e, quick) {
    e.preventDefault();
    setError('');
    const r = await fetch(quick ? '/api/quick-login' : '/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const d = await r.json();
    if (!d.ok) return setError(d.error || 'Invalid credentials');
    setUser(d.user);
    setPid(d.user.id);
    setView('dashboard');
  }

  async function openAdmin() {
    setAdminMsg('');
    setView('admin');
    const r = await fetch('/api/admin');
    const d = await r.json();
    setAdminMsg(d.ok ? d.marker + ' - ' + d.message : '403 Forbidden: ' + d.error);
  }

  async function loadProfile(id) {
    setView('profile');
    setPid(id);
    const r = await fetch('/api/profile/' + id);
    const d = await r.json();
    setProfile(d.ok ? d.profile : { display_name: d.error, email: '-', role: '-' });
  }

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    setUser(null);
    setView('login');
  }

  const controls = [
    ['V1 · SQL Injection', 'Parameterized SQLite statements', 'Active'],
    ['V2 · Authentication', 'Scrypt hash + timingSafeEqual check', 'Active'],
    ['V3 · Admin Access', 'Server-enforced session RBAC', 'Active'],
    ['V4 · Profile IDOR', 'Owner-or-admin record authorization', 'Active'],
    ['V5 · Directory XSS', 'Auto-escaped React text rendering', 'Active']
  ];

  if (!user && view !== 'search') return (
    <div className="dot-bg" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', color: '#18181b' }}>
      <style>{css}</style>
      <div className="card-3d view-anim" onMouseMove={e => tiltOn(e, 5)} onMouseLeave={tiltOff} style={{ width: '100%', maxWidth: 400, background: '#ffffff', border: '1px solid #e4e4e7', borderRadius: 14, padding: 32, boxShadow: '0 10px 28px rgba(0,0,0,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 26, height: 26, borderRadius: 7, background: '#18181b', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'badgeSpin 10s linear infinite' }}>
              <div style={{ width: 10, height: 10, border: '2px solid #ffffff', borderRadius: 2 }} />
            </div>
            <span style={{ fontWeight: 700, fontSize: 15, letterSpacing: -0.3 }}>Staff Portal</span>
          </div>
          <span style={{ fontSize: 11, fontWeight: 600, color: '#15803d', background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '2px 8px', borderRadius: 999 }}>Hardened</span>
        </div>

        <h1 style={{ margin: '0 0 4px', fontSize: 21, fontWeight: 700, letterSpacing: -0.4 }}>
          {view === 'quick' ? 'Quick Sign-In' : 'Sign in to workspace'}
        </h1>
        <p style={{ margin: '0 0 20px', fontSize: 13.5, color: '#71717a' }}>
          {view === 'quick' ? 'Password verification remains required.' : 'Use your employee account credentials.'}
        </p>

        <div style={{ display: 'flex', background: '#f4f4f5', padding: 3, borderRadius: 9, marginBottom: 18 }}>
          {[['login', 'Standard'], ['quick', 'Quick Login']].map(([mode, label]) => (
            <button key={mode} type="button" onClick={() => { setError(''); setView(mode); }} style={{ flex: 1, padding: '6px 0', borderRadius: 7, border: 'none', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', background: view === mode ? '#ffffff' : 'transparent', color: view === mode ? '#18181b' : '#71717a', boxShadow: view === mode ? '0 1px 2px rgba(0,0,0,0.06)' : 'none' }}>
              {label}
            </button>
          ))}
        </div>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13, padding: '9px 12px', borderRadius: 8, marginBottom: 14 }}>
            {error}
          </div>
        )}

        <form onSubmit={e => submitLogin(e, view === 'quick')} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#3f3f46', marginBottom: 5 }}>Username</label>
            <input placeholder="alice" value={username} onChange={e => setUsername(e.target.value)} required style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: 8, border: '1px solid #d4d4d8', fontSize: 14, outline: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#3f3f46', marginBottom: 5 }}>Password</label>
            <input type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: 8, border: '1px solid #d4d4d8', fontSize: 14, outline: 'none' }} />
          </div>
          <button className="ui-btn" type="submit" style={{ marginTop: 4, background: '#18181b', color: '#ffffff', border: 'none', borderRadius: 8, padding: '10px 14px', fontSize: 14, fontWeight: 600 }}>
            Continue
          </button>
        </form>

        <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid #f4f4f5', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, color: '#71717a' }}>
          <span>Quick fill user:</span>
          <div style={{ display: 'flex', gap: 6 }}>
            {['alice', 'bob', 'admin'].map(u => (
              <button key={u} type="button" onClick={() => setUsername(u)} style={{ background: '#f4f4f5', border: '1px solid #e4e4e7', borderRadius: 6, padding: '2px 8px', fontSize: 11.5, fontWeight: 600, color: '#3f3f46', cursor: 'pointer' }}>
                {u}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="dot-bg" style={{ minHeight: '100vh', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', color: '#18181b' }}>
      <style>{css}</style>
      <header style={{ background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(8px)', borderBottom: '1px solid #e4e4e7', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 20px', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 22, height: 22, borderRadius: 6, background: '#18181b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: 8, height: 8, border: '1.8px solid #fff', borderRadius: 1.5 }} />
              </div>
              <span style={{ fontWeight: 700, fontSize: 14.5, letterSpacing: -0.3 }}>Staff Portal</span>
            </div>
            {user && (
              <nav style={{ display: 'flex', gap: 4 }}>
                {[['dashboard', 'Overview'], ['profile', 'My Profile'], ['search', 'Directory'], ['admin', 'Admin']].map(([k, label]) => (
                  <button key={k} onClick={() => k === 'profile' ? loadProfile(user.id) : (k === 'admin' ? openAdmin() : setView(k))} style={{ padding: '6px 12px', borderRadius: 7, border: 'none', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', background: view === k ? '#f4f4f5' : 'transparent', color: view === k ? '#18181b' : '#71717a' }}>
                    {label}
                  </button>
                ))}
              </nav>
            )}
          </div>
          {user && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 11, fontFamily: 'monospace', background: '#f4f4f5', border: '1px solid #e4e4e7', padding: '3px 8px', borderRadius: 6, color: '#3f3f46' }}>
                LOGGED_IN_MARKER · {user.username} ({user.role})
              </span>
              <button className="ui-btn" onClick={logout} style={{ padding: '6px 11px', borderRadius: 7, border: '1px solid #e4e4e7', background: '#ffffff', color: '#3f3f46', fontSize: 12.5, fontWeight: 600 }}>
                Sign out
              </button>
            </div>
          )}
        </div>
      </header>

      <main style={{ maxWidth: 960, margin: '0 auto', padding: '28px 20px' }}>
        <div key={view} className="view-anim">
          {view === 'dashboard' && user && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
                <div>
                  <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: -0.4 }}>Welcome back, {user.username}</h1>
                  <p style={{ margin: '3px 0 0', fontSize: 13.5, color: '#71717a' }}>Authenticated session active · Role: <strong>{user.role}</strong></p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="ui-btn" onClick={() => loadProfile(user.id)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #e4e4e7', background: '#fff', fontSize: 13, fontWeight: 600, color: '#18181b' }}>View ID Badge</button>
                  <button className="ui-btn" onClick={openAdmin} style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: '#18181b', fontSize: 13, fontWeight: 600, color: '#fff' }}>Test Admin Route</button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginBottom: 18 }}>
                <div className="card-3d" onMouseMove={e => tiltOn(e, 5)} onMouseLeave={tiltOff} style={{ background: '#ffffff', border: '1px solid #e4e4e7', borderRadius: 12, padding: 20 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#71717a', marginBottom: 8 }}>CURRENT SESSION</div>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>{user.username} <span style={{ fontSize: 12, fontWeight: 600, color: '#2563eb', background: '#eff6ff', padding: '2px 8px', borderRadius: 999, marginLeft: 6 }}>ID #{user.id}</span></div>
                  <div style={{ fontSize: 13, color: '#52525b', marginTop: 6 }}>Access Level: <strong>{user.role}</strong> · HttpOnly Session Cookie</div>
                </div>

                <div className="card-3d" onMouseMove={e => tiltOn(e, 5)} onMouseLeave={tiltOff} style={{ background: '#ffffff', border: '1px solid #e4e4e7', borderRadius: 12, padding: 20 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#71717a', marginBottom: 8 }}>QUICK DIRECTORY LOOKUP</div>
                  <form onSubmit={e => { e.preventDefault(); setQ(dashQ); setShownQ(dashQ); setView('search'); window.history.replaceState({}, '', '/search?q=' + encodeURIComponent(dashQ)); }} style={{ display: 'flex', gap: 8 }}>
                    <input value={dashQ} onChange={e => setDashQ(e.target.value)} placeholder="Search staff directory..." style={{ flex: 1, padding: '8px 11px', borderRadius: 8, border: '1px solid #d4d4d8', fontSize: 13.5 }} />
                    <button className="ui-btn" type="submit" style={{ background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 600 }}>Search</button>
                  </form>
                </div>
              </div>

              <div style={{ background: '#ffffff', border: '1px solid #e4e4e7', borderRadius: 12, overflow: 'hidden' }}>
                <div style={{ padding: '13px 18px', borderBottom: '1px solid #f4f4f5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13.5, fontWeight: 700 }}>Server Security Controls</span>
                  <span style={{ fontSize: 12, color: '#71717a' }}>5 / 5 Enforced</span>
                </div>
                {controls.map(([name, desc, st], i) => (
                  <div key={name} style={{ padding: '11px 18px', borderTop: i === 0 ? 'none' : '1px solid #f4f4f5', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13.5 }}>
                    <div><strong>{name}</strong> <span style={{ color: '#71717a', marginLeft: 8 }}>{desc}</span></div>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: '#15803d', background: '#f0fdf4', padding: '2px 9px', borderRadius: 999 }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#16a34a' }} />{st}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {view === 'profile' && profile && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20, alignItems: 'start' }}>
              <div className="card-3d" onMouseMove={e => tiltOn(e, 9)} onMouseLeave={tiltOff} style={{ background: 'linear-gradient(145deg, #18181b 0%, #27272a 100%)', color: '#ffffff', borderRadius: 16, padding: 28, boxShadow: '0 20px 36px rgba(0,0,0,0.16)', border: '1px solid #3f3f46' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                  <span style={{ fontSize: 11, letterSpacing: 1.4, color: '#a1a1aa', fontWeight: 700 }}>EMPLOYEE ACCESS PASS</span>
                  <span style={{ fontSize: 12, fontFamily: 'monospace', background: 'rgba(255,255,255,0.1)', padding: '3px 9px', borderRadius: 6 }}>ID #{pid}</span>
                </div>
                <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: -0.3 }}>{profile.display_name}</div>
                <div style={{ fontSize: 13.5, color: '#a1a1aa', marginTop: 4, marginBottom: 20 }}>{profile.email}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 14, borderTop: '1px solid #3f3f46', fontSize: 12.5 }}>
                  <span style={{ color: '#a1a1aa' }}>Role: <strong style={{ color: '#fff' }}>{profile.role}</strong></span>
                  <span style={{ color: '#4ade80', fontWeight: 600 }}>● Owner Guard Active</span>
                </div>
              </div>

              <div style={{ background: '#ffffff', border: '1px solid #e4e4e7', borderRadius: 12, padding: 22 }}>
                <h3 style={{ margin: '0 0 6px', fontSize: 15.5 }}>IDOR Access Verification</h3>
                <p style={{ margin: '0 0 14px', fontSize: 13, color: '#71717a' }}>Switch profile IDs below to verify unauthorized record requests are blocked with HTTP 403.</p>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {[1, 2, 3].map(n => (
                    <button key={n} className="ui-btn" onClick={() => loadProfile(n)} style={{ padding: '7px 14px', borderRadius: 8, border: '1px solid #d4d4d8', fontWeight: 600, fontSize: 13, background: Number(pid) === n ? '#18181b' : '#fff', color: Number(pid) === n ? '#fff' : '#18181b' }}>
                      Profile #{n}
                    </button>
                  ))}
                  <input type="number" value={pid} onChange={e => loadProfile(e.target.value)} style={{ width: 64, padding: '7px 9px', borderRadius: 8, border: '1px solid #d4d4d8', fontSize: 13 }} />
                </div>
              </div>
            </div>
          )}

          {view === 'admin' && (
            <div className="card-3d" onMouseMove={e => tiltOn(e, 4)} onMouseLeave={tiltOff} style={{ background: '#ffffff', border: '1px solid #e4e4e7', borderRadius: 12, padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h2 style={{ margin: 0, fontSize: 17 }}>Admin Console Authorization</h2>
                <button className="ui-btn" onClick={openAdmin} style={{ padding: '6px 12px', borderRadius: 7, border: '1px solid #d4d4d8', background: '#fff', fontSize: 12.5, fontWeight: 600 }}>Re-test /api/admin</button>
              </div>
              <div style={{ padding: '12px 14px', borderRadius: 8, fontSize: 14, fontWeight: 600, background: adminMsg.includes('403') ? '#fef2f2' : '#f0fdf4', color: adminMsg.includes('403') ? '#b91c1c' : '#15803d', border: '1px solid ' + (adminMsg.includes('403') ? '#fecaca' : '#bbf7d0') }}>
                {adminMsg}
              </div>
            </div>
          )}

          {view === 'search' && (
            <div className="card-3d" onMouseMove={e => tiltOn(e, 4)} onMouseLeave={tiltOff} style={{ background: '#ffffff', border: '1px solid #e4e4e7', borderRadius: 12, padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                <h2 style={{ margin: 0, fontSize: 17 }}>Directory Search</h2>
                <button type="button" onClick={() => { const x = '<span id=xss-probe>XSS_MARKER</span>'; setQ(x); setShownQ(x); }} style={{ background: '#f4f4f5', border: '1px solid #e4e4e7', borderRadius: 7, padding: '5px 10px', fontSize: 12, fontWeight: 600, color: '#3f3f46', cursor: 'pointer' }}>
                  Test XSS Payload
                </button>
              </div>
              <form onSubmit={e => { e.preventDefault(); setShownQ(q); window.history.replaceState({}, '', '/search?q=' + encodeURIComponent(q)); }} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search employee name or query..." style={{ flex: 1, padding: '9px 12px', borderRadius: 8, border: '1px solid #d4d4d8', fontSize: 14 }} />
                <button className="ui-btn" type="submit" style={{ background: '#18181b', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 18px', fontSize: 13.5, fontWeight: 600 }}>Search</button>
              </form>
              <div style={{ background: '#fafafa', border: '1px solid #e4e4e7', borderRadius: 8, padding: '11px 14px', fontSize: 14 }}>
                Results for: <span style={{ fontFamily: 'monospace' }}>{shownQ}</span>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
