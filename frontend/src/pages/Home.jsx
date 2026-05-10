import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { io } from 'socket.io-client';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const SOCKET_SERVER = API.replace(/\/api$/, "");

const STATS = [
    { value: '50K+', label: 'Active Jobs' },
    { value: '12K+', label: 'Companies' },
    { value: '200K+', label: 'Job Seekers' },
    { value: '98%', label: 'Placement Rate' },
];

const MARQUEE_COMPANIES = [
    'Google', 'Meta', 'Stripe', 'Notion', 'Figma', 'Linear',
    'Vercel', 'Supabase', 'OpenAI', 'Shopify', 'Airbnb', 'Netflix',
];

// Singleton socket
let socket;
function getSocket() {
    if (!socket) socket = io(SOCKET_SERVER, { autoConnect: true });
    return socket;
}

function playNotifSound() {
    try {
        const ctx  = new (window.AudioContext || window.webkitAudioContext)();
        const osc  = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.4);
    } catch {}
}

// ── Toast notification ────────────────────────────────────────────────────────
function Toast({ toasts, onDismiss, onOpen }) {
    if (!toasts.length) return null;
    return (
        <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 w-72 pointer-events-none">
            {toasts.map(t => (
                <div key={t.id}
                    className="pointer-events-auto bg-[#0f1728] border border-sky-500/30 rounded-2xl shadow-2xl shadow-black/60 p-3.5 flex items-start gap-3"
                    style={{ animation: 'slideInRight 0.3s ease' }}
                >
                    <div className="w-8 h-8 rounded-xl bg-sky-500/20 flex items-center justify-center text-xs font-bold text-sky-300 flex-shrink-0">
                        {t.name?.[0]?.toUpperCase() || "?"}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-[10px] text-slate-500 font-medium">New message</p>
                        <p className="text-[11px] font-bold text-white truncate">{t.name}</p>
                        <p className="text-[10px] text-slate-400 truncate">{t.text}</p>
                    </div>
                    <div className="flex flex-col gap-1.5 flex-shrink-0">
                        <button onClick={() => { onOpen(t); onDismiss(t.id); }}
                            className="text-[10px] font-bold text-sky-400 hover:text-sky-300">View</button>
                        <button onClick={() => onDismiss(t.id)}
                            className="text-[10px] text-slate-600 hover:text-slate-300 leading-none">✕</button>
                    </div>
                </div>
            ))}
        </div>
    );
}

function useInView(threshold = 0.15) {
    const ref = useRef(null);
    const [inView, setInView] = useState(false);
    useEffect(() => {
        const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setInView(true); }, { threshold });
        if (ref.current) obs.observe(ref.current);
        return () => obs.disconnect();
    }, []);
    return [ref, inView];
}

export default function HomePage() {
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    const [heroRef, heroIn]   = useInView(0.05);
    const [statsRef, statsIn] = useInView();
    const [jobsRef, jobsIn]   = useInView();

    const [mousePos, setMousePos]   = useState({ x: 0, y: 0 });
    const [recentJobs, setRecentJobs] = useState([]);
    const [menuOpen, setMenuOpen]   = useState(false);
    const [toasts, setToasts]       = useState([]);
    const menuRef = useRef(null);

    // ── Global socket — receive notifications even from home page ─────────────
    useEffect(() => {
        if (!user?.id) return;
        const sock = getSocket();
        sock.emit("join_room", user.id);

        const onMessage = (raw) => {
            const id = Date.now() + Math.random();
            setToasts(prev => [...prev, {
                id,
                name: raw.senderName || (user.role === 'employer' ? "Applicant" : "Employer"),
                text: raw.text || "Sent you a message",
                senderId: raw.senderId || raw.sender,
            }]);
            playNotifSound();
            setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 6000);
        };

        sock.on("receive_message", onMessage);
        return () => sock.off("receive_message", onMessage);
    }, [user?.id, user?.role]);

    function dismissToast(id) { setToasts(prev => prev.filter(t => t.id !== id)); }
    function openToast(t) {
        if (user?.role === 'employer') navigate('/employer/dashboard/chats');
        else navigate('/jobseeker/dashboard/chats');
    }

    useEffect(() => {
        fetch(`${API}/jobs`)
            .then(r => r.json())
            .then(data => {
                const arr = Array.isArray(data) ? data : (data.jobs || []);
                setRecentJobs(arr.slice(0, 3));
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        const h = (e) => setMousePos({ x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight });
        window.addEventListener('mousemove', h);
        return () => window.removeEventListener('mousemove', h);
    }, []);

    useEffect(() => {
        const h = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
        window.addEventListener('click', h);
        return () => window.removeEventListener('click', h);
    }, []);

    // Where job click goes: employer sees jobs but can't apply; seeker applies
    function handleJobClick() {
        if (!user) { navigate('/auth?tab=register&role=job_seeker'); return; }
        if (user.role === 'employer') { navigate('/employer/dashboard'); return; }
        navigate('/jobs');
    }

    return (
        <div className="min-h-screen bg-[#080C14] text-white overflow-x-hidden">
            <style>{`
                @keyframes marquee { from { transform:translateX(0) } to { transform:translateX(-50%) } }
                @keyframes slideInRight { from { opacity:0; transform:translateX(24px) } to { opacity:1; transform:translateX(0) } }
            `}</style>

            <Toast toasts={toasts} onDismiss={dismissToast} onOpen={openToast} />

            {/* ── NAV ── */}
            <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 sm:px-8 py-5 backdrop-blur-md bg-[#080C14]/70 border-b border-white/5">
                <span className="font-black text-2xl tracking-tight">Work<span className="text-sky-400">Hub</span></span>
                <div className="flex items-center gap-3">
                    {user ? (
                        <>
                            <div ref={menuRef} className="relative">
                                <button
                                    onClick={(e) => { e.stopPropagation(); setMenuOpen(o => !o); }}
                                    className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-all duration-200"
                                >
                                    <div className="w-6 h-6 rounded-full bg-sky-500 flex items-center justify-center text-xs font-bold text-white">
                                        {user.name?.[0]?.toUpperCase()}
                                    </div>
                                    <span className="text-sm text-slate-300 font-medium hidden sm:block">{user.name}</span>
                                    <span className="text-xs text-sky-400 hidden sm:block capitalize">· {user.role === 'job_seeker' ? 'Job Seeker' : 'Employer'}</span>
                                </button>
                                {menuOpen && (
                                    <div className="absolute right-0 top-full mt-3 w-48 overflow-hidden rounded-3xl border border-white/10 bg-[#0C1421] shadow-2xl shadow-black/20">
                                        <button onClick={() => { setMenuOpen(false); navigate('/profile'); }}
                                            className="w-full px-4 py-3 text-left text-sm text-slate-200 hover:bg-white/5 transition-colors">My profile</button>
                                        <button onClick={() => { setMenuOpen(false); logout(); }}
                                            className="w-full px-4 py-3 text-left text-sm text-red-300 hover:bg-red-500/10 transition-colors">Log out</button>
                                    </div>
                                )}
                            </div>
                            <button
                                onClick={() => navigate(user.role === 'employer' ? '/employer/dashboard' : '/jobseeker/dashboard')}
                                className="px-5 py-2 text-sm font-semibold bg-sky-500 hover:bg-sky-400 text-white rounded-full transition-all duration-200 hover:shadow-lg hover:shadow-sky-500/30 active:scale-95"
                            >
                                Dashboard
                            </button>
                        </>
                    ) : (
                        <>
                            <button onClick={() => navigate('/auth?tab=login')}
                                className="px-5 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors duration-200">
                                Sign in
                            </button>
                            <button onClick={() => navigate('/auth?tab=register')}
                                className="px-5 py-2 text-sm font-semibold bg-sky-500 hover:bg-sky-400 text-white rounded-full transition-all duration-200 hover:shadow-lg hover:shadow-sky-500/30 active:scale-95">
                                Get started
                            </button>
                        </>
                    )}
                </div>
            </nav>

            {/* ── HERO ── */}
            <section
                ref={heroRef}
                className="relative min-h-screen flex flex-col items-center justify-center px-6 pt-24 pb-16 text-center"
                style={{ background: `radial-gradient(ellipse at ${50 + mousePos.x * 10}% ${40 + mousePos.y * 10}%, rgba(14,165,233,0.12) 0%, transparent 65%)` }}
            >
                <div className="absolute inset-0 opacity-[0.04]"
                    style={{ backgroundImage:'linear-gradient(rgba(255,255,255,1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,1) 1px,transparent 1px)', backgroundSize:'60px 60px' }} />
                <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute bottom-1/3 right-1/4 w-56 h-56 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

                <div className="relative z-10 flex flex-col items-center"
                    style={{ opacity: heroIn ? 1 : 0, transform: heroIn ? 'translateY(0)' : 'translateY(32px)', transition: 'opacity 0.8s ease, transform 0.8s ease' }}>
                    <span className="inline-flex items-center gap-2 px-4 py-1.5 mb-8 rounded-full border border-sky-500/30 bg-sky-500/10 text-sky-400 text-xs font-semibold tracking-wider uppercase">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                        50,000+ jobs live right now
                    </span>

                    <h1 className="text-5xl sm:text-7xl font-black tracking-tight leading-[1.05] max-w-4xl">
                        Find work that{' '}
                        <span className="relative">
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-indigo-400">actually fits</span>
                            <svg className="absolute -bottom-1 left-0 w-full" height="6" viewBox="0 0 300 6" fill="none">
                                <path d="M0 5 Q75 0 150 5 Q225 10 300 5" stroke="url(#ul)" strokeWidth="2" fill="none"/>
                                <defs><linearGradient id="ul" x1="0" y1="0" x2="300" y2="0"><stop offset="0%" stopColor="#38bdf8"/><stop offset="100%" stopColor="#818cf8"/></linearGradient></defs>
                            </svg>
                        </span>
                    </h1>

                    <p className="mt-7 text-lg text-slate-400 max-w-xl leading-relaxed">
                        WorkHub connects talented professionals with great companies. Whether you're hiring or job hunting, we make the process fast and transparent.
                    </p>

                    <div className="mt-10 flex flex-col sm:flex-row items-center gap-4">
                        {user ? (
                            <>
                                <button
                                    onClick={() => navigate(user.role === 'employer' ? '/employer/dashboard' : '/jobseeker/dashboard')}
                                    className="group px-8 py-3.5 bg-sky-500 hover:bg-sky-400 text-white font-semibold rounded-full text-sm transition-all duration-200 hover:shadow-xl hover:shadow-sky-500/30 active:scale-95 flex items-center gap-2"
                                >
                                    Go to Dashboard
                                    <span className="group-hover:translate-x-1 transition-transform duration-200">→</span>
                                </button>
                                {/* Employers can browse jobs (but can't apply) */}
                                {user.role === 'job_seeker' && (
                                    <button onClick={() => navigate('/jobs')}
                                        className="px-8 py-3.5 border border-white/15 hover:border-white/30 text-slate-300 hover:text-white font-semibold rounded-full text-sm transition-all duration-200 hover:bg-white/5 active:scale-95">
                                        Browse Jobs
                                    </button>
                                )}
                            </>
                        ) : (
                            <>
                                <button onClick={() => navigate('/auth?tab=register&role=job_seeker')}
                                    className="group px-8 py-3.5 bg-sky-500 hover:bg-sky-400 text-white font-semibold rounded-full text-sm transition-all duration-200 hover:shadow-xl hover:shadow-sky-500/30 active:scale-95 flex items-center gap-2">
                                    Browse Jobs
                                    <span className="group-hover:translate-x-1 transition-transform duration-200">→</span>
                                </button>
                                <button onClick={() => navigate('/auth?tab=register&role=employer')}
                                    className="px-8 py-3.5 border border-white/15 hover:border-white/30 text-slate-300 hover:text-white font-semibold rounded-full text-sm transition-all duration-200 hover:bg-white/5 active:scale-95">
                                    Post a Job
                                </button>
                            </>
                        )}
                    </div>
                </div>

                <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-40">
                    <div className="w-px h-10 bg-gradient-to-b from-transparent to-white animate-pulse" />
                    <span className="text-xs tracking-widest uppercase text-slate-500">Scroll</span>
                </div>
            </section>

            {/* ── MARQUEE ── */}
            <div className="border-y border-white/5 py-5 overflow-hidden">
                <div className="flex gap-14 whitespace-nowrap" style={{ animation: 'marquee 22s linear infinite' }}>
                    {[...MARQUEE_COMPANIES, ...MARQUEE_COMPANIES].map((c, i) => (
                        <span key={i} className="text-slate-600 text-sm font-semibold tracking-widest uppercase">{c}</span>
                    ))}
                </div>
            </div>

            {/* ── STATS ── */}
            <section ref={statsRef} className="py-24 px-6">
                <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-px bg-white/5 rounded-2xl overflow-hidden border border-white/5">
                    {STATS.map((s, i) => (
                        <div key={i} className="bg-[#0D1220] p-8 text-center"
                            style={{ opacity: statsIn ? 1 : 0, transform: statsIn ? 'translateY(0)' : 'translateY(20px)', transition: `opacity 0.6s ease ${i * 0.1}s, transform 0.6s ease ${i * 0.1}s` }}>
                            <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-br from-sky-400 to-indigo-400">{s.value}</div>
                            <div className="text-xs text-slate-500 mt-1.5 uppercase tracking-wider font-medium">{s.label}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── LATEST JOBS ── */}
            <section ref={jobsRef} className="py-16 px-6 pb-28">
                <div className="max-w-5xl mx-auto">
                    <div className="flex items-end justify-between mb-10">
                        <div>
                            <h2 className="text-4xl font-black tracking-tight">Latest Jobs</h2>
                            <p className="text-slate-400 mt-2 text-base">
                                {user?.role === 'employer'
                                    ? "Jobs posted on WorkHub — post your own from your dashboard."
                                    : "Fresh listings from verified employers."}
                            </p>
                        </div>
                        {user?.role !== 'employer' && (
                            <button onClick={handleJobClick}
                                className="hidden sm:flex items-center gap-2 text-sm font-semibold text-sky-400 hover:text-sky-300 transition-colors">
                                View all jobs
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                            </button>
                        )}
                    </div>

                    {recentJobs.length === 0 ? (
                        <div className="grid md:grid-cols-3 gap-4">
                            {[0,1,2].map(i => (
                                <div key={i} className="bg-[#0D1220] border border-white/5 rounded-2xl p-6 animate-pulse">
                                    <div className="w-10 h-10 rounded-xl bg-white/5 mb-4" />
                                    <div className="h-4 bg-white/5 rounded-lg mb-2 w-3/4" />
                                    <div className="h-3 bg-white/5 rounded-lg mb-4 w-1/2" />
                                    <div className="h-3 bg-white/5 rounded-lg w-2/3" />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="grid md:grid-cols-3 gap-4">
                            {recentJobs.map((job, i) => {
                                const colors = ['from-sky-500 to-blue-600','from-violet-500 to-purple-600','from-emerald-500 to-teal-600'];
                                const canApply = user?.role !== 'employer';
                                return (
                                    <div key={job._id}
                                        className={`group bg-[#0D1220] border border-white/5 rounded-2xl p-6 transition-all duration-200 ${canApply ? 'hover:border-sky-500/25 hover:bg-[#0f1628] cursor-pointer' : 'cursor-default opacity-80'}`}
                                        style={{ opacity: jobsIn ? (canApply ? 1 : 0.75) : 0, transform: jobsIn ? 'translateY(0)' : 'translateY(20px)', transition: `opacity 0.5s ease ${i * 0.1}s, transform 0.5s ease ${i * 0.1}s, border-color 0.2s, background 0.2s` }}
                                        onClick={canApply ? handleJobClick : undefined}
                                    >
                                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${colors[i % colors.length]} flex items-center justify-center text-white font-black text-sm mb-4`}>
                                            {(job.company || '?')[0].toUpperCase()}
                                        </div>
                                        <h3 className="font-bold text-white text-sm mb-1 line-clamp-1">{job.title}</h3>
                                        <p className="text-sky-400/80 text-xs font-medium mb-3">{job.company}</p>
                                        <div className="flex flex-wrap gap-x-3 gap-y-1">
                                            <span className="flex items-center gap-1 text-xs text-slate-500">
                                                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                                                {job.location}
                                            </span>
                                            {job.salary && <span className="text-xs text-emerald-400/80 font-semibold">{job.salary}</span>}
                                        </div>
                                        {/* Employer: show "View only" tag */}
                                        {!canApply && (
                                            <div className="mt-3 text-[10px] text-slate-600 font-medium">Employers cannot apply</div>
                                        )}
                                        {canApply && (
                                            <div className="mt-4 flex items-center gap-1 text-xs text-sky-400 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                                                View job <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {user?.role !== 'employer' && (
                        <div className="mt-6 sm:hidden text-center">
                            <button onClick={handleJobClick}
                                className="px-6 py-2.5 border border-white/15 hover:border-white/30 text-slate-300 hover:text-white text-sm font-semibold rounded-full transition-all duration-200">
                                View all jobs →
                            </button>
                        </div>
                    )}
                </div>
            </section>

            {/* ── FOOTER ── */}
            <footer className="border-t border-white/5 py-8 px-8 flex items-center justify-between">
                <span className="font-black text-lg tracking-tight text-slate-600">Work<span className="text-sky-800">Hub</span></span>
                <span className="text-slate-600 text-xs">© 2025 WorkHub. All rights reserved.</span>
            </footer>
        </div>
    );
}