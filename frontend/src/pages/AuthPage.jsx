import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { NotificationProvider, useNotifications } from '../components/NotificationToast';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const GOOGLE_CLIENT_ID = '499479592817-m1jtlghkmldhqvflbob94rf2ouh8iaco.apps.googleusercontent.com' ;

// ─── Floating label input ──────────────────────────────────────────────────
function Field({ label, id, type = 'text', value, onChange, autoComplete }) {
  const [focused, setFocused] = useState(false);
  const active = focused || value.length > 0;
  return (
    <div className="relative">
      <label
        htmlFor={id}
        className={`absolute left-4 transition-all duration-200 pointer-events-none select-none ${
          active ? 'top-2 text-[10px] text-sky-400 font-semibold tracking-wider uppercase' : 'top-4 text-sm text-slate-500'
        }`}
      >
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={onChange}
        className={`w-full pt-6 pb-2 px-4 rounded-xl bg-[#0D1220] border text-white text-sm outline-none transition-all duration-200 ${
          active
            ? focused ? 'border-sky-500 shadow-[0_0_0_3px_rgba(14,165,233,0.15)]' : 'border-white/20'
            : 'border-white/10 hover:border-white/20'
        }`}
      />
    </div>
  );
}

// ─── Role card ─────────────────────────────────────────────────────────────
function RoleCard({ value, label, sub, icon, selected, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      className={`relative flex flex-col items-start gap-1 p-4 rounded-xl border transition-all duration-200 text-left w-full ${
        selected
          ? 'border-sky-500 bg-sky-500/10 shadow-[0_0_0_1px_rgba(14,165,233,0.3)]'
          : 'border-white/10 bg-[#0D1220] hover:border-white/25'
      }`}
    >
      {selected && (
        <span className="absolute top-3 right-3 w-4 h-4 rounded-full bg-sky-500 flex items-center justify-center">
          <svg width="8" height="6" viewBox="0 0 8 6" fill="none"><path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </span>
      )}
      <span className="text-xl">{icon}</span>
      <span className="text-sm font-semibold text-white">{label}</span>
      <span className="text-xs text-slate-500">{sub}</span>
    </button>
  );
}

// ─── Google button ─────────────────────────────────────────────────────────
function GoogleBtn({ children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-white/10 bg-[#0D1220] hover:bg-[#131c2e] hover:border-white/20 text-sm font-medium text-white transition-all duration-200 active:scale-[0.98]"
    >
      <svg width="18" height="18" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
      </svg>
      {children}
    </button>
  );
}

// ─── Spinner ───────────────────────────────────────────────────────────────
function Spinner() {
  return (
    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
    </svg>
  );
}

// ─── Main component ────────────────────────────────────────────────────────
export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { saveUser, user } = useAuth();

  const initialTab = searchParams.get('tab') || 'login';
  const initialRole = searchParams.get('role') || 'job_seeker';

  const [tab, setTab] = useState(initialTab);
  const [role, setRole] = useState(initialRole);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const googleBtnRef = useRef(null);

  // Form fields
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({ name: '', email: '', password: '' });

  // ── Notifications ────────────────────────────────────────────────────────
  const { notifications, dismissNotif, openNotif } = useNotifications(user?.id);
  const handleOpenNotif = () => {
    if (user?.role === 'job_seeker') navigate('/jobseeker/dashboard/chats');
    else if (user?.role === 'employer') navigate('/employer/dashboard/chats');
  };

  useEffect(() => {
    setTimeout(() => setMounted(true), 50);
  }, []);

  // Load Google Identity Services
  useEffect(() => {
    const scriptId = 'google-gsi';
    if (document.getElementById(scriptId)) return;
    const script = document.createElement('script');
    script.id = scriptId;
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
  }, []);

  function switchTab(t) {
    setTab(t);
    setError('');
    setSuccess('');
  }

  function handleRedirect(user) {
    if (user.role === 'employer') navigate('/employer/dashboard');
    else navigate('/jobs');
  }

  // ── Login ─────────────────────────────────────────────────────────────────
  async function handleLogin(e) {
    e.preventDefault();
    if (!loginForm.email || !loginForm.password) {
      setError('Please fill in all fields.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginForm.email, password: loginForm.password }),
      });
      const data = await res.json();
      if (data.success) {
        saveUser(data.token, data.user);
        setSuccess('Login successful! Redirecting...');
        setTimeout(() => handleRedirect(data.user), 1000);
      } else {
        setError(data.message || 'Login failed.');
      }
    } catch {
      setError('Cannot reach server. Make sure your backend is running.');
    } finally {
      setLoading(false);
    }
  }

  // ── Register ──────────────────────────────────────────────────────────────
  async function handleRegister(e) {
    e.preventDefault();
    const { name, email, password } = regForm;
    if (!name || !email || !password) {
      setError('Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json();
      if (data.success) {
        saveUser(data.token, data.user);
        setSuccess('Account created! Redirecting...');
        setTimeout(() => handleRedirect(data.user), 1000);
      } else {
        setError(data.message || 'Registration failed.');
      }
    } catch {
      setError('Cannot reach server. Make sure your backend is running.');
    } finally {
      setLoading(false);
    }
  }

  // ── Google ────────────────────────────────────────────────────────────────
  function handleGoogleSignIn() {
    if (!window.google) {
      setError('Google Sign-In is loading. Please wait a moment and try again.');
      return;
    }
    setGoogleLoading(true);
    setError('');
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: async ({ credential }) => {
        try {
          const res = await fetch(`${API}/auth/google`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ credential, role }),
          });
          const data = await res.json();
          if (data.success) {
            saveUser(data.token, data.user);
            setSuccess('Google sign-in successful! Redirecting...');
            setTimeout(() => handleRedirect(data.user), 1000);
          } else {
            setError(data.message || 'Google sign-in failed.');
          }
        } catch {
          setError('Cannot reach server. Make sure your backend is running.');
        } finally {
          setGoogleLoading(false);
        }
      },
    });
    window.google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        // Fallback: render a popup directly
        window.google.accounts.id.renderButton(
          document.createElement('div'),
          { theme: 'outline', size: 'large' }
        );
        window.google.accounts.id.prompt();
        setGoogleLoading(false);
      }
    });
  }

  return (
    <div className="min-h-screen bg-[#080C14] flex">
      <NotificationProvider notifications={notifications} onDismiss={dismissNotif} onOpen={handleOpenNotif} />
      {/* LEFT PANEL */}
      <div
        className="hidden lg:flex flex-col justify-between w-[440px] flex-shrink-0 p-12 relative overflow-hidden"
        style={{
          background: 'linear-gradient(145deg, #0D1729 0%, #080C14 100%)',
          borderRight: '1px solid rgba(255,255,255,0.05)',
        }}
      >
        {/* Grid bg */}
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-sky-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <button onClick={() => navigate('/')} className="font-black text-2xl tracking-tight text-white hover:opacity-80 transition-opacity">
            Work<span className="text-sky-400">Hub</span>
          </button>
        </div>

        <div className="relative z-10 space-y-8">
          {[
            { icon: '🎯', title: 'Smart job matching', desc: 'AI finds roles that actually match your skills.' },
            { icon: '⚡', title: 'Apply in seconds', desc: 'One profile, unlimited applications.' },
            { icon: '💼', title: 'Verified companies', desc: 'Every employer is screened and verified.' },
          ].map((item, i) => (
            <div key={i} className="flex gap-4 items-start">
              <span className="text-2xl flex-shrink-0 mt-0.5">{item.icon}</span>
              <div>
                <p className="font-semibold text-white text-sm">{item.title}</p>
                <p className="text-slate-500 text-xs mt-0.5 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="relative z-10">
          <p className="text-slate-600 text-xs">© 2025 WorkHub. Connecting talent with opportunity.</p>
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div
          className="w-full max-w-md"
          style={{
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'translateY(0)' : 'translateY(20px)',
            transition: 'opacity 0.5s ease, transform 0.5s ease',
          }}
        >
          {/* Mobile logo */}
          <div className="lg:hidden mb-8 text-center">
            <button onClick={() => navigate('/')} className="font-black text-2xl tracking-tight text-white">
              Work<span className="text-sky-400">Hub</span>
            </button>
          </div>

          {/* Tab switcher */}
          <div className="flex gap-1 p-1 bg-[#0D1220] rounded-2xl border border-white/5 mb-8">
            {['login', 'register'].map((t) => (
              <button
                key={t}
                onClick={() => switchTab(t)}
                className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-all duration-200 ${
                  tab === t
                    ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {t === 'login' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>

          {/* Alert */}
          {error && (
            <div className="flex items-start gap-3 mb-5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              <span className="mt-0.5 flex-shrink-0">✕</span>
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="flex items-center gap-3 mb-5 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm">
              <span>✓</span>
              <span>{success}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h1 className="text-2xl font-black text-white tracking-tight">Welcome back</h1>
                <p className="text-slate-500 text-sm mt-1">Sign in to your WorkHub account</p>
              </div>

              <Field
                label="Email address"
                id="l-email"
                type="email"
                autoComplete="email"
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
              />
              <Field
                label="Password"
                id="l-password"
                type="password"
                autoComplete="current-password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-sky-500 hover:bg-sky-400 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-xl text-sm transition-all duration-200 hover:shadow-lg hover:shadow-sky-500/25 active:scale-[0.98] flex items-center justify-center gap-2"
              >
                {loading ? <><Spinner /> Signing in...</> : 'Sign in'}
              </button>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-white/5" />
                <span className="text-xs text-slate-600">or</span>
                <div className="flex-1 h-px bg-white/5" />
              </div>

              <GoogleBtn onClick={handleGoogleSignIn}>
                {googleLoading ? <><Spinner /> Connecting...</> : 'Continue with Google'}
              </GoogleBtn>

              <p className="text-center text-xs text-slate-600 pt-1">
                Don't have an account?{' '}
                <button type="button" onClick={() => switchTab('register')} className="text-sky-400 hover:text-sky-300 font-semibold transition-colors">
                  Create one
                </button>
              </p>
            </form>
          )}

          {/* REGISTER FORM */}
          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <h1 className="text-2xl font-black text-white tracking-tight">Create account</h1>
                <p className="text-slate-500 text-sm mt-1">Join WorkHub and start today</p>
              </div>

              <Field
                label="Full name"
                id="r-name"
                autoComplete="name"
                value={regForm.name}
                onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
              />
              <Field
                label="Email address"
                id="r-email"
                type="email"
                autoComplete="email"
                value={regForm.email}
                onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
              />
              <Field
                label="Password"
                id="r-password"
                type="password"
                autoComplete="new-password"
                value={regForm.password}
                onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
              />

              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-2.5">I am a</p>
                <div className="grid grid-cols-2 gap-3">
                  <RoleCard value="job_seeker" label="Job Seeker" sub="Looking for work" icon="🔍" selected={role === 'job_seeker'} onSelect={setRole} />
                  <RoleCard value="employer" label="Employer" sub="Hiring talent" icon="🏢" selected={role === 'employer'} onSelect={setRole} />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-sky-500 hover:bg-sky-400 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-xl text-sm transition-all duration-200 hover:shadow-lg hover:shadow-sky-500/25 active:scale-[0.98] flex items-center justify-center gap-2"
              >
                {loading ? <><Spinner /> Creating account...</> : 'Create account'}
              </button>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-white/5" />
                <span className="text-xs text-slate-600">or</span>
                <div className="flex-1 h-px bg-white/5" />
              </div>

              <GoogleBtn onClick={handleGoogleSignIn}>
                {googleLoading ? <><Spinner /> Connecting...</> : 'Sign up with Google'}
              </GoogleBtn>

              <p className="text-center text-xs text-slate-600 pt-1">
                Already have an account?{' '}
                <button type="button" onClick={() => switchTab('login')} className="text-sky-400 hover:text-sky-300 font-semibold transition-colors">
                  Sign in
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}