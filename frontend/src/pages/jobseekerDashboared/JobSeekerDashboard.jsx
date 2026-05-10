import { useEffect, useState, useCallback } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { io } from 'socket.io-client';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const SOCKET_SERVER = API.replace(/\/api$/, "");

// ── Singleton socket (shared with chat page) ─────────────────────────────────
let socket;
function getSocket() {
    if (!socket) socket = io(SOCKET_SERVER, { autoConnect: true });
    return socket;
}

// ── Notification sound ────────────────────────────────────────────────────────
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

// ── Toast notifications ───────────────────────────────────────────────────────
function NotificationToast({ notifications, onDismiss, onOpen }) {
    if (!notifications.length) return null;
    return (
        <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 w-72 pointer-events-none">
            {notifications.map(n => (
                <div key={n.id}
                    className="pointer-events-auto bg-[#0f1728] border border-sky-500/30 rounded-2xl shadow-2xl shadow-black/60 p-3.5 flex items-start gap-3"
                    style={{ animation: 'slideInRight 0.3s ease' }}
                >
                    <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-500/30 flex items-center justify-center text-sm font-bold text-sky-300 flex-shrink-0 overflow-hidden">
                        {n.avatar
                            ? <img src={n.avatar} alt="" className="w-full h-full object-cover" />
                            : (n.senderName?.[0]?.toUpperCase() || "?")}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-[10px] text-sky-500 font-bold uppercase tracking-wider">New message</p>
                        <p className="text-[12px] font-bold text-white truncate">{n.senderName || "Employer"}</p>
                        <p className="text-[10px] text-slate-400 truncate mt-0.5">{n.text}</p>
                    </div>
                    <div className="flex flex-col gap-1.5 flex-shrink-0">
                        <button onClick={() => { onOpen(n); onDismiss(n.id); }}
                            className="text-[10px] font-bold text-sky-400 hover:text-sky-300 transition-colors">View</button>
                        <button onClick={() => onDismiss(n.id)}
                            className="text-[10px] text-slate-600 hover:text-slate-300 leading-none">✕</button>
                    </div>
                </div>
            ))}
        </div>
    );
}

const navItems = [
    { to: 'jobs',         label: 'Browse Jobs',      icon: '💼' },
    { to: 'applications', label: 'My Applications',  icon: '📨' },
    { to: 'chats',        label: 'Messages',          icon: '💬' },
];

// ── Sidebar content (extracted as plain JSX factory, NOT a React component,
//    to avoid remount issues inside the dashboard) ────────────────────────────
function SidebarInner({ user, logout, navigate, activeSection, setSidebarOpen, chatUnread }) {
    return (
        <div className="flex flex-col h-full overflow-hidden">
            <div className="px-5 py-5 border-b border-white/5 flex-shrink-0">
                <button onClick={() => navigate('/')} className="font-black text-lg tracking-tight text-white hover:opacity-75 transition-opacity">
                    Work<span className="text-sky-400">Hub</span>
                </button>
                <p className="text-[10px] text-slate-600 mt-0.5 uppercase tracking-widest font-semibold">Job Seeker Dashboard</p>
            </div>

            <div className="px-4 py-4 border-b border-white/5 flex-shrink-0">
                <div className="flex items-center gap-3 px-2">
                    <div className="w-9 h-9 rounded-xl overflow-hidden flex-shrink-0">
                        {user?.avatarUrl
                            ? <img src={user.avatarUrl} alt="" className="w-full h-full object-cover" />
                            : <div className="w-full h-full bg-gradient-to-br from-sky-500 to-indigo-500 flex items-center justify-center text-sm font-black text-white">{user?.name?.[0]?.toUpperCase()}</div>
                        }
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                    </div>
                </div>
            </div>

            <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
                {navItems.map(item => {
                    const isActive = activeSection === item.to;
                    return (
                        <button key={item.to} type="button"
                            onClick={() => { navigate(`/jobseeker/dashboard/${item.to}`); setSidebarOpen(false); }}
                            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive ? 'bg-sky-500/12 text-sky-300 border border-sky-500/15' : 'text-slate-500 hover:text-slate-300 hover:bg-white/4'}`}
                        >
                            <span>{item.icon}</span>
                            {item.label}
                            {item.to === 'chats' && chatUnread > 0 && (
                                <span className="ml-auto w-5 h-5 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-400 text-[10px] font-black flex items-center justify-center">
                                    {chatUnread}
                                </span>
                            )}
                        </button>
                    );
                })}
            </nav>

            <div className="px-3 py-3 border-t border-white/5 space-y-0.5 flex-shrink-0">
                <button onClick={() => { navigate('/profile'); setSidebarOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:text-slate-300 hover:bg-white/4 transition-all">
                    <span>👤</span> My Profile
                </button>
                <button onClick={() => navigate('/jobs')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:text-slate-300 hover:bg-white/4 transition-all">
                    <span>🔎</span> More Jobs
                </button>
                <button onClick={logout}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:text-red-400 hover:bg-red-500/5 transition-all">
                    <span>🚪</span> Log out
                </button>
            </div>
        </div>
    );
}

export default function JobSeekerDashboard() {
    const { user, logout, getToken } = useAuth();
    const navigate   = useNavigate();
    const location   = useLocation();

    const [mounted, setMounted]             = useState(false);
    const [sidebarOpen, setSidebarOpen]     = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [chatUnread, setChatUnread]       = useState(0);

    const isOnChat = location.pathname.endsWith('/chats');

    const activeSection = location.pathname.endsWith('/applications')
        ? 'applications'
        : isOnChat ? 'chats' : 'jobs';

    useEffect(() => { setTimeout(() => setMounted(true), 60); }, []);

    // ── Global socket: show notifications from ANY page in the dashboard ──────
    useEffect(() => {
        if (!user?.id) return;
        const sock = getSocket();
        sock.emit("join_room", user.id);

        const onMessage = (raw) => {
            if (!location.pathname.endsWith('/chats')) {
                const id = Date.now() + Math.random();
                setNotifications(prev => [...prev, {
                    id,
                    senderId  : raw.senderId || raw.sender,
                    senderName: raw.senderName || "Employer",
                    text      : raw.text || "Sent you a message",
                    avatar    : raw.senderAvatar || null,
                }]);
                setChatUnread(prev => prev + 1);
                playNotifSound();
                setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 5000);
            }
        };

        sock.on("receive_message", onMessage);
        return () => sock.off("receive_message", onMessage);
    }, [user?.id, location.pathname]);

    useEffect(() => { if (isOnChat) setChatUnread(0); }, [isOnChat]);

    const dismissNotif = useCallback((id) => setNotifications(prev => prev.filter(n => n.id !== id)), []);
    const openNotif    = useCallback(() => navigate('/jobseeker/dashboard/chats'), [navigate]);

    return (
        <>
            <style>{`
                @keyframes slideInRight {
                    from { opacity:0; transform:translateX(20px); }
                    to   { opacity:1; transform:translateX(0); }
                }
            `}</style>

            <NotificationToast notifications={notifications} onDismiss={dismissNotif} onOpen={openNotif} />

            <div className="h-screen bg-[#080C14] text-white flex overflow-hidden"
                style={{ opacity: mounted ? 1 : 0, transition: 'opacity 0.35s ease' }}>

                {/* Desktop sidebar — hidden on chat page (chat is full width) */}
                {!isOnChat && (
                    <aside className="hidden lg:flex flex-col w-60 flex-shrink-0 border-r border-white/5 bg-[#090D18] h-screen overflow-hidden">
                        <SidebarInner user={user} logout={logout} navigate={navigate}
                            activeSection={activeSection} setSidebarOpen={setSidebarOpen} chatUnread={chatUnread} />
                    </aside>
                )}

                {/* Mobile sidebar overlay */}
                {sidebarOpen && !isOnChat && (
                    <div className="lg:hidden fixed inset-0 z-50 flex">
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
                        <aside className="relative z-10 w-60 bg-[#090D18] border-r border-white/5 h-full overflow-y-auto">
                            <SidebarInner user={user} logout={logout} navigate={navigate}
                                activeSection={activeSection} setSidebarOpen={setSidebarOpen} chatUnread={chatUnread} />
                        </aside>
                    </div>
                )}

                <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
                    {/* Mobile top bar — hidden on chat (chat has its own header) */}
                    {!isOnChat && (
                        <div className="lg:hidden flex items-center gap-3 px-4 py-4 border-b border-white/5 bg-[#080C14]/90 backdrop-blur-md flex-shrink-0">
                            <button onClick={() => setSidebarOpen(true)}
                                className="w-8 h-8 rounded-lg border border-white/8 flex items-center justify-center text-slate-400 hover:text-white flex-shrink-0">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
                                </svg>
                            </button>
                            <span className="font-black text-white">Work<span className="text-sky-400">Hub</span></span>
                            {chatUnread > 0 && (
                                <button onClick={() => navigate('/jobseeker/dashboard/chats')}
                                    className="ml-auto flex items-center gap-1.5 bg-rose-500/15 border border-rose-500/30 text-rose-400 text-[11px] font-bold px-2.5 py-1 rounded-lg">
                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z"/></svg>
                                    {chatUnread}
                                </button>
                            )}
                        </div>
                    )}

                    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
                        <Outlet />
                    </div>
                </main>
            </div>
        </>
    );
}