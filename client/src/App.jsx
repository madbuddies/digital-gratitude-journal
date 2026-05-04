import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BookOpen, Heart, Home, Leaf, LogOut, MessageCircle, Moon, Settings, Sparkles, Sun, User, Wind } from 'lucide-react';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const moods = ['😄', '🙂', '😐', '😔', '😢'];
const defaultEntries = [
  { title: 'Grateful for My Family', date: '2025-03-12', mood: '😄', text: 'My family supported me today and made me feel safe.' },
  { title: 'Beautiful Morning Walk', date: '2025-03-13', mood: '🙂', text: 'Fresh air, flowers and silence helped me reset.' },
  { title: 'Productive Internship Day', date: '2025-03-14', mood: '😄', text: 'I completed an important task and learned something new.' },
  { title: 'Coffee with a Friend', date: '2025-03-15', mood: '🙂', text: 'A simple conversation lifted my mood.' },
  { title: 'Completed My Project', date: '2025-03-16', mood: '😄', text: 'A major milestone felt rewarding.' }
];
const prompts = [
  'What is one thing you received with kindness?',
  'Which small moment made your day lighter?',
  'Who made you feel supported today?',
  'What are you learning to appreciate?',
  'What did nature teach you today?'
];

function App() {
  const [page, setPage] = useState(localStorage.getItem('gj_token') ? 'dashboard' : 'landing');
  const [view, setView] = useState('home');
  const [token, setToken] = useState(localStorage.getItem('gj_token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('gj_user') || 'null'));
  const [entries, setEntries] = useState(defaultEntries);
  const [toast, setToast] = useState('');
  const [dark, setDark] = useState(localStorage.getItem('gj_theme') === 'dark');
  const [navHidden, setNavHidden] = useState(false);
  const [historyStack, setHistoryStack] = useState(['landing']);

  const authed = Boolean(token && user);
  const moodCounts = useMemo(() => moods.map(m => entries.filter(e => e.mood === m).length), [entries]);

  useEffect(() => {
    document.body.classList.toggle('dark', dark);
    localStorage.setItem('gj_theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const current = window.scrollY;
      setNavHidden(current > last && current > 120);
      last = current;
    };
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let startX = 0;
    const down = e => { startX = e.touches?.[0]?.clientX || 0; };
    const up = e => {
      const endX = e.changedTouches?.[0]?.clientX || 0;
      if (startX < 35 && endX - startX > 95) goBack();
    };
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchend', up, { passive: true });
    return () => {
      window.removeEventListener('touchstart', down);
      window.removeEventListener('touchend', up);
    };
  }, [page, view, historyStack]);

  useEffect(() => { if (token) loadEntries(); }, [token]);

  function notify(message) {
    setToast(message);
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => setToast(''), 2300);
  }

  function navigate(nextPage, nextView = view) {
    setHistoryStack(stack => [...stack, `${page}:${view}`]);
    setPage(nextPage);
    if (nextView) setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goBack() {
    if (view !== 'home' && page === 'dashboard') {
      setView('home');
      return;
    }
    if (page === 'signup') { setPage('login'); return; }
    if (page === 'login') { setPage('landing'); return; }
    if (page === 'dashboard') { setPage('landing'); return; }
    const previous = historyStack.at(-1);
    if (previous) {
      const [p, v] = previous.split(':');
      setPage(p || 'landing');
      setView(v || 'home');
      setHistoryStack(stack => stack.slice(0, -1));
    }
  }

  async function api(path, options = {}) {
    const res = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : '',
        ...(options.headers || {})
      }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Request failed');
    return data;
  }

  function saveSession(nextToken, nextUser) {
    setToken(nextToken);
    setUser(nextUser);
    localStorage.setItem('gj_token', nextToken);
    localStorage.setItem('gj_user', JSON.stringify(nextUser));
    const saved = JSON.parse(localStorage.getItem('gj_saved_logins') || '[]');
    const filtered = saved.filter(x => x.email !== nextUser.email);
    localStorage.setItem('gj_saved_logins', JSON.stringify([{ email: nextUser.email, name: nextUser.name }, ...filtered].slice(0, 4)));
  }

  async function handleAuth(mode, payload) {
    try {
      const data = await api(mode === 'signup' ? '/auth/register' : '/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      saveSession(data.token, data.user);
      setPage('dashboard');
      setView('home');
      notify(mode === 'signup' ? 'Account created successfully' : 'Logged in successfully');
    } catch (err) {
      notify(err.message);
    }
  }

  async function loadEntries() {
    try {
      const data = await api('/entries');
      setEntries(data.length ? data : defaultEntries);
    } catch {
      setEntries(defaultEntries);
    }
  }

  async function addEntry(entry) {
    try {
      const saved = await api('/entries', { method: 'POST', body: JSON.stringify(entry) });
      setEntries([saved, ...entries]);
      setView('history');
      notify('Journal entry saved');
    } catch {
      setEntries([{ ...entry, _id: crypto.randomUUID() }, ...entries]);
      setView('history');
      notify('Saved in preview mode');
    }
  }

  async function updateProfile(profile) {
    try {
      const updated = await api('/profile', { method: 'PUT', body: JSON.stringify(profile) });
      setUser(updated);
      localStorage.setItem('gj_user', JSON.stringify(updated));
      notify('Profile updated');
    } catch {
      const updated = { ...user, ...profile };
      setUser(updated);
      localStorage.setItem('gj_user', JSON.stringify(updated));
      notify('Profile updated locally');
    }
  }

  function logout() {
    setToken('');
    setUser(null);
    localStorage.removeItem('gj_token');
    localStorage.removeItem('gj_user');
    setPage('login');
    setView('home');
    notify('Logged out safely');
  }

  return <>
    <BackgroundMagic />
    <FloatingDock hidden={navHidden} page={page} view={view} onBack={goBack} onHome={() => { setPage('landing'); setView('home'); }} onLogin={() => setPage(authed ? 'dashboard' : 'login')} />
    <div className="page-transition">
      {page === 'landing' && <Landing onNavigate={navigate} authed={authed} />}
      {page === 'login' && <Auth mode="login" onSubmit={handleAuth} setPage={setPage} />}
      {page === 'signup' && <Auth mode="signup" onSubmit={handleAuth} setPage={setPage} />}
      {page === 'dashboard' && <Dashboard user={user} entries={entries} moodCounts={moodCounts} view={view} setView={setView} addEntry={addEntry} logout={logout} dark={dark} setDark={setDark} updateProfile={updateProfile} />}
    </div>
    {toast && <div className="toast show">{toast}</div>}
  </>;
}

function FloatingDock({ hidden, page, view, onBack, onHome, onLogin }) {
  return <nav className={`floating-dock ${hidden ? 'hide' : ''}`}>
    <button onClick={onBack}>←</button>
    <button onClick={onHome}><Home size={16}/> <span>Home</span></button>
    <button onClick={onLogin}>{page === 'dashboard' ? <User size={16}/> : <Sparkles size={16}/>} <span>{page === 'dashboard' ? 'Dashboard' : 'Login'}</span></button>
    <small>Home / {page === 'dashboard' ? `Dashboard / ${view}` : page}</small>
  </nav>;
}

function BackgroundMagic() {
  return <>
    <div className="ambient-orb orb-one" />
    <div className="ambient-orb orb-two" />
    <div className="ambient-orb orb-three" />
    <div className="petal-field" aria-hidden="true">
      {Array.from({ length: 28 }).map((_, i) => <span key={i} className="petal" style={{ '--x': `${(i * 37) % 100}vw`, '--delay': `${(i % 10) * .8}s`, '--duration': `${9 + (i % 8)}s` }} />)}
    </div>
  </>;
}

function Landing({ onNavigate, authed }) {
  const [prompt, setPrompt] = useState(prompts[0]);
  return <main className="landing-page">
    <header className="topnav container glass-panel nav-main">
      <button className="brand clean-button" onClick={() => onNavigate('landing')}><span className="brand-mark">✿</span><span><strong>Bloom Journal</strong><small>Gratitude, mood & mindful moments</small></span></button>
      <nav className="nav-links"><a href="#features">Features</a><a href="#gallery">Inspiration</a><a href="#howItWorks">How it works</a><button className="btn btn-ghost" onClick={() => onNavigate(authed ? 'dashboard' : 'login')}>{authed ? 'Dashboard' : 'Log in'}</button></nav>
    </header>

    <section className="hero container">
      <div className="hero-copy reveal">
        <span className="eyebrow">A realistic botanical wellness website</span>
        <h1>Turn small moments into a beautiful gratitude habit.</h1>
        <p>Write private reflections, track your emotions, save mindful memories, and enjoy a calm animated website with flowers, glass cards, images, mood graphs, and a real MERN backend.</p>
        <div className="hero-actions"><button className="btn btn-primary" onClick={() => onNavigate(authed ? 'dashboard' : 'signup')}>Start your journal</button><button className="btn btn-soft" onClick={() => onNavigate('dashboard')}>Explore dashboard</button></div>
        <div className="metric-row"><div><strong>MERN</strong><span>Real backend</span></div><div><strong>JWT</strong><span>Secure login</span></div><div><strong>Atlas</strong><span>Cloud data</span></div></div>
      </div>
      <div className="hero-visual reveal delay-1">
        <div className="photo-stack">
          <img src="https://images.unsplash.com/photo-1517840933437-c41356892b35?auto=format&fit=crop&w=900&q=80" alt="Journal and flowers" />
          <div className="floating-card quote-widget"><span>Today’s prompt</span><strong>{prompt}</strong><button className="mini-btn" onClick={() => setPrompt(prompts[Math.floor(Math.random() * prompts.length)])}>New prompt</button></div>
          <div className="floating-card streak-widget"><strong>🔥 9 day streak</strong><span>Keep blooming</span></div>
        </div>
        <div className="phone-preview"><div className="phone-notch"/><span className="phone-label">Daily check-in</span><h3>I am grateful for...</h3><p>a peaceful morning, my family, and one small win.</p><div className="mood-row"><span>😄</span><span>🙂</span><span>😌</span><span>🌸</span></div></div>
      </div>
    </section>

    <section id="features" className="container section-pad"><SectionTitle label="Why it feels real" title="Designed like a polished wellness product."/><div className="feature-grid"><Feature icon="✍️" title="Guided journaling" text="Daily prompts, mood selection, and saved entries using MongoDB through Express APIs."/><Feature icon="🌸" title="Animated flowers" text="Floating petals, glowing gradients, watercolor backgrounds, and realistic botanical visuals."/><Feature icon="📊" title="Mood insights" text="A custom chart helps the user understand emotional patterns over time."/><Feature icon="🧘" title="Calm timer" text="A breathing timer adds an innovative mindfulness feature before writing."/></div></section>
    <section id="gallery" className="container inspiration-section reveal"><SectionTitle label="Visual inspiration" title="Soft, realistic imagery makes it feel premium."/><div className="gallery-grid"><img src="https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=900&q=80" alt="Flowers"/><img src="https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=900&q=80" alt="Notebook with flowers"/><img src="https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80" alt="Peaceful nature"/></div></section>
    <section id="howItWorks" className="container section-pad how-card reveal"><div><span className="eyebrow">How it works</span><h2>Pause. Write. Grow.</h2><p>Begin with a 30-second breathing moment, choose your mood, write one grateful thought, then watch your emotional pattern become clearer.</p></div><button className="btn btn-primary" onClick={() => onNavigate(authed ? 'dashboard' : 'signup')}>Try the experience</button></section>
  </main>;
}

function SectionTitle({ label, title }) { return <div className="section-title reveal"><span>{label}</span><h2>{title}</h2></div>; }
function Feature({ icon, title, text }) { return <article className="feature-card reveal"><span>{icon}</span><h3>{title}</h3><p>{text}</p></article>; }

function Auth({ mode, setPage, onSubmit }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [name, setName] = useState('');
  const saved = JSON.parse(localStorage.getItem('gj_saved_logins') || '[]');
  const isSignup = mode === 'signup';
  function submit(e) {
    e.preventDefault();
    if (isSignup && password !== repeat) return alert('Passwords do not match');
    onSubmit(mode, { email, password, name });
  }
  return <section className="auth-page">
    <button className="back-btn" onClick={() => setPage(isSignup ? 'login' : 'landing')}>← {isSignup ? 'Back to login' : 'Back home'}</button>
    <div className="auth-shell">
      <div className="auth-art"><h2>{isSignup ? 'Create your garden' : 'Welcome back'}</h2><p>Your private garden of gratitude is waiting. Save beautiful thoughts and watch your mood bloom.</p></div>
      <form className="auth-card glass-panel" onSubmit={submit}>
        <h2>{isSignup ? 'Sign up' : 'Log in'}</h2><p className="muted center">Continue your mindful routine</p>
        <div className="auth-socials"><button type="button">🌐 Continue with Google</button><button type="button"> Continue with Apple</button><button type="button">📱 Continue with Phone</button></div>
        {!isSignup && saved.length > 0 && <div className="saved-logins"><small>Saved logins</small>{saved.map(x => <button type="button" key={x.email} onClick={() => setEmail(x.email)}>🌿 {x.name || x.email}<span>{x.email}</span></button>)}</div>}
        <div className="or">or</div>
        {isSignup && <label><span>Name</span><input value={name} onChange={e => setName(e.target.value)} autoComplete="name" placeholder="Your name" /></label>}
        <label><span>Email address</span><input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" required /></label>
        <label><span>Password</span><input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={isSignup ? 'new-password' : 'current-password'} placeholder="Enter password" required /></label>
        {isSignup && <label><span>Repeat password</span><input type="password" value={repeat} onChange={e => setRepeat(e.target.value)} autoComplete="new-password" placeholder="Repeat password" required /></label>}
        <button type="submit" className="btn btn-primary full">{isSignup ? 'Create account' : 'Continue'}</button>
        <p className="auth-switch">{isSignup ? 'Already have an account?' : "Don't have an account?"} <button type="button" onClick={() => setPage(isSignup ? 'login' : 'signup')}>{isSignup ? 'Log in' : 'Sign up'}</button></p>
      </form>
    </div>
  </section>;
}

function Dashboard({ user, entries, moodCounts, view, setView, addEntry, logout, dark, setDark, updateProfile }) {
  const displayName = user?.name || 'Anusha';
  const menu = [
    ['home', 'Home', Home], ['write', "Write Today's Gratitude", BookOpen], ['history', 'View Diary Entry', Leaf], ['mood', 'Check my Mood Improvement', Heart], ['mindful', 'Mindful Timer', Wind], ['chat', 'Chat with Friends', MessageCircle], ['posts', 'Posts', Sparkles], ['profile', 'My Profile', User], ['settings', 'Setting', Settings]
  ];
  return <section className="dashboard-page">
    <aside className="sidebar glass-panel"><div className="brand side-brand"><span className="brand-mark">✿</span><span><strong>Bloom Journal</strong><small>MERN wellness app</small></span></div><div className="side-user"><div className="avatar">{initials(displayName)}</div><h4>{displayName}</h4><p>{user?.role || 'Mindful Writer'}</p></div><div className="menu">{menu.map(([id, label, Icon]) => <button key={id} className={`menu-btn ${view === id ? 'active' : ''}`} onClick={() => setView(id)}><Icon size={17}/>{label}</button>)}</div></aside>
    <main className="main-content"><div className="topbar-app"><div><span className="eyebrow">Dashboard</span><h1>Good Morning, <span>{displayName}</span> 🌞</h1><p className="muted">What are you grateful for today?</p></div><div className="date-chip">{new Date().toLocaleDateString('en-GB', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}</div></div>
      {view === 'home' && <HomeView entries={entries} moodCounts={moodCounts} setView={setView}/>} {view === 'write' && <WriteEntry addEntry={addEntry}/>} {view === 'history' && <History entries={entries}/>} {view === 'mood' && <MoodGraph counts={moodCounts} entries={entries}/>} {view === 'mindful' && <MindfulTimer/>} {view === 'chat' && <Chat/>} {view === 'posts' && <Posts/>} {view === 'profile' && <Profile user={user} updateProfile={updateProfile}/>} {view === 'settings' && <SettingsView dark={dark} setDark={setDark} logout={logout}/>} </main>
  </section>;
}
function initials(name='A') { return name.split(' ').filter(Boolean).slice(0,2).map(p=>p[0].toUpperCase()).join('') || 'A'; }

function HomeView({ entries, moodCounts, setView }) {
  const cards = [['write','✍️',"Write Today's Gratitude",'Create a new mindful entry.'], ['history','📖','View Diary Entry','See recent reflections.'], ['mood','📊','Check my Mood Improvement','Track emotional trends.'], ['mindful','🪷','Mindful Timer','Relax before writing.'], ['chat','💬','Chat with Friends','Community-inspired UI.'], ['profile','👤','My Profile','Update profile details.']];
  return <><div className="stats-grid"><div className="stat-card"><strong>{entries.length}</strong><span>Total entries</span></div><div className="stat-card"><strong>{Math.max(...moodCounts)}</strong><span>Top mood count</span></div><div className="stat-card"><strong>30s</strong><span>Calm timer</span></div></div><div className="cards three-cols">{cards.map(([id, icon, title, text]) => <button className="action-card" key={id} onClick={() => setView(id)}><span className="action-icon">{icon}</span><strong>{title}</strong><p>{text}</p></button>)}</div></>;
}

function WriteEntry({ addEntry }) {
  const [mood, setMood] = useState('😄');
  function submit(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    addEntry({ title: fd.get('title'), date: fd.get('date'), text: fd.get('text'), mood });
    e.currentTarget.reset();
  }
  return <div className="panel"><div className="panel-header split"><h2>Write today's gratitude</h2><span className="muted">Choose one mood</span></div><form className="form-stack" onSubmit={submit}><div className="two-col-fields"><label><span>Title</span><input name="title" placeholder="Grateful for my family" required/></label><label><span>Date</span><input name="date" type="date" defaultValue={new Date().toISOString().slice(0,10)} required/></label></div><label><span>Write today's gratitude</span><textarea name="text" rows="7" placeholder="Today I am grateful because..." required/></label><div><span className="label-title">Mood</span><div className="mood-picker">{moods.map(m => <button key={m} type="button" className={`mood-btn ${mood===m?'selected':''}`} onClick={() => setMood(m)}>{m}</button>)}</div></div><button className="btn btn-primary self-end">Save</button></form></div>;
}
function History({ entries }) { return <div className="panel"><div className="panel-header split"><h2>Journal History</h2><span className="muted">Saved entries from MongoDB</span></div><div className="table-wrap"><table><thead><tr><th>Title</th><th>Date</th><th>Mood</th></tr></thead><tbody>{entries.map((entry, i) => <tr key={entry._id || i}><td><strong>{entry.title}</strong><p>{entry.text}</p></td><td>{formatDate(entry.date)}</td><td>{entry.mood}</td></tr>)}</tbody></table></div></div>; }
function formatDate(v) { if (!v) return ''; return new Date(v + 'T00:00:00').toLocaleDateString('en-GB'); }

function MoodGraph({ counts, entries }) {
  const max = Math.max(...counts, 5);
  const bestIndex = counts.indexOf(Math.max(...counts));
  return <div className="panel mood-panel"><div className="panel-header"><h2>Mood Graph</h2><p className="muted">This graph shows how many times you selected each mood.</p></div><div className="chart-card">{moods.map((m, i) => <div className="bar-item" key={m}><span>{counts[i]}</span><div className="bar-track"><div className="bar-fill" style={{ height: `${(counts[i] / max) * 100}%` }} /></div><b>{m}</b></div>)}</div><p className="insight">You most often selected {moods[bestIndex]}. This suggests your recent reflections are leaning {bestIndex < 2 ? 'positive overall' : 'mixed, so continue writing and checking in with yourself'}.</p><div className="recent-mini"><h3>Recent emotions</h3>{entries.slice(0,3).map((e,i)=><span key={i}>{e.mood} {e.title}</span>)}</div></div>;
}

function MindfulTimer() {
  const [seconds, setSeconds] = useState(30);
  const [running, setRunning] = useState(false);
  useEffect(() => { if (!running) return; if (seconds <= 0) { setRunning(false); return; } const t = setTimeout(() => setSeconds(s => s - 1), 1000); return () => clearTimeout(t); }, [running, seconds]);
  const phase = seconds > 20 ? 'Inhale slowly' : seconds > 10 ? 'Hold softly' : 'Exhale gently';
  return <div className="panel mindful-panel"><div className="panel-header"><h2>Mindful breathing timer</h2><p className="muted">Follow the glowing lotus and moon to relax your mind before journaling.</p></div><div className={`breath-scene ${running ? 'active' : ''}`}><div className="moon-glow"><span>🌙</span></div><div className="lotus-breath">🪷</div><strong>{seconds}s</strong><small>{phase}</small><div className="ripple r1"/><div className="ripple r2"/></div><div className="hero-actions center-actions"><button className="btn btn-primary" onClick={() => { setSeconds(30); setRunning(true); }}>Start 30 sec calm</button><button className="btn btn-soft" onClick={() => { setRunning(false); setSeconds(30); }}>Reset</button></div></div>;
}

function Chat() { const [friend, setFriend] = useState('David'); const [messages, setMessages] = useState(['Hey! What made you smile today?', 'I had a peaceful morning walk 🌿']); const friends = ['David','Alen','Barbra','Sofi','Lenaa','Ron']; return <div className="chat-layout"><div className="chat-list panel"><h2>Chat</h2>{friends.map(f => <button key={f} className={`chat-user ${friend===f?'active':''}`} onClick={() => { setFriend(f); setMessages([`Hi! This is ${f}. How are you feeling today?`, 'I am doing well and staying grateful 😊']); }}>{f}</button>)}</div><div className="chat-window panel"><div className="panel-header split"><h2>{friend}</h2><span className="status-pill">online</span></div><div className="messages">{messages.map((m,i)=><div key={i} className={`message ${i%2?'mine':'other'}`}>{m}</div>)}</div><form className="chat-input-row" onSubmit={e=>{e.preventDefault(); const input=e.currentTarget.elements.msg; if(input.value.trim()) setMessages([...messages,input.value.trim()]); input.value='';}}><input name="msg" placeholder="type..."/><button className="btn btn-primary">Send</button></form></div></div>; }
function Posts() { return <div className="cards three-cols posts-grid">{[['David','Today was calm and productive. I am grateful for progress.','https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=600&q=80'],['Sofi','Little wins matter a lot, especially during busy weeks.','https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=600&q=80'],['Ron','Kindness, slow thinking and better choices made my day.','https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=600&q=80']].map(p => <article className="post-card panel" key={p[0]}><img src={p[2]} alt="post"/><h3>{p[0]}</h3><p>{p[1]}</p></article>)}</div>; }
function Profile({ user, updateProfile }) { return <div className="profile-grid"><div className="panel profile-card"><div className="profile-avatar-large">{initials(user?.name || 'A')}</div><h2>{user?.name || 'Ammme'}</h2><p>{user?.role || 'Web developer'}</p><div className="profile-meta"><span>🎨 Hobbies: Art, reading</span><span>📍 {user?.location || 'Pune, India'}</span><span>📧 {user?.email || 'user@mail.com'}</span><span>📞 +91-4545873947</span></div></div><form className="panel form-stack" onSubmit={e=>{e.preventDefault(); const fd = new FormData(e.currentTarget); updateProfile({ name: fd.get('name'), role: fd.get('role'), location: fd.get('location') }); }}><h2>Edit Profile</h2><label><span>Name</span><input name="name" defaultValue={user?.name || ''}/></label><label><span>Role</span><input name="role" defaultValue={user?.role || ''}/></label><label><span>Location</span><input name="location" defaultValue={user?.location || ''}/></label><button className="btn btn-primary self-end">Update Profile</button></form></div>; }
function SettingsView({ dark, setDark, logout }) { return <div className="cards two-cols"><div className="panel"><Moon/><h2>Appearance</h2><p className="muted">Switch between light and warm-dark mode.</p><button className="btn btn-primary" onClick={() => setDark(!dark)}>Toggle Theme</button></div><div className="panel"><LogOut/><h2>Account</h2><p className="muted">Logout securely and return to saved login screen.</p><button className="btn btn-soft" onClick={logout}>Logout</button></div></div>; }

createRoot(document.getElementById('root')).render(<App />);
