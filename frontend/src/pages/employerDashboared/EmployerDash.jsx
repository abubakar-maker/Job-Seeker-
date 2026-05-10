import { useState, useEffect, useCallback } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { io } from 'socket.io-client';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const SOCKET_SERVER = API.replace(/\/api$/, "");

// Same singleton the chat pages use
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

// ── Toast Notification ────────────────────────────────────────────────────────
function NotificationToast({ notifications, onDismiss, onOpen }) {
    if (!notifications.length) return null;
    return (
        <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 w-72 pointer-events-none">
            {notifications.map(n => (
                <div key={n.id}
                    className="pointer-events-auto bg-[#0f1728] border border-sky-500/30 rounded-2xl shadow-2xl shadow-black/60 p-4 flex items-start gap-3"
                    style={{ animation: 'slideInRight 0.3s ease' }}
                >
                    <div className="w-9 h-9 rounded-xl bg-violet-500/20 border border-violet-500/30 flex items-center justify-center text-sm font-bold text-violet-300 flex-shrink-0">
                        {n.senderName?.[0]?.toUpperCase() || "?"}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-bold text-white truncate">{n.senderName || "New message"}</p>
                        <p className="text-[10px] text-slate-400 truncate mt-0.5">{n.text}</p>
                    </div>
                    <div className="flex flex-col gap-1.5 flex-shrink-0">
                        <button onClick={() => { onOpen(n); onDismiss(n.id); }}
                            className="text-[10px] font-bold text-sky-400 hover:text-sky-300 transition-colors">
                            View
                        </button>
                        <button onClick={() => onDismiss(n.id)}
                            className="text-[10px] text-slate-600 hover:text-slate-400 transition-colors leading-none">
                            ✕
                        </button>
                    </div>
                </div>
            ))}
        </div>
    );
}

// ── Sidebar ───────────────────────────────────────────────────────────────────
function EmployerSidebar({ user, appCounts, chatUnread, activeSection, navigate, logout, setSidebarOpen }) {
    const btn = (section, label, icon, badge) => {
        const isActive = activeSection === section;
        return (
            <button
                onClick={() => { navigate(`/employer/dashboard/${section}`); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive ? 'bg-sky-500/12 text-sky-300 border border-sky-500/15' : 'text-slate-500 hover:text-slate-300 hover:bg-white/4'}`}
            >
                {icon}
                {label}
                {badge}
            </button>
        );
    };

    return (
        <div className="flex flex-col h-full overflow-hidden">
            <div className="px-5 py-5 border-b border-white/5 flex-shrink-0">
                <button onClick={() => navigate('/')} className="font-black text-lg tracking-tight text-white hover:opacity-75 transition-opacity">
                    Work<span className="text-sky-400">Hub</span>
                </button>
                <p className="text-[10px] text-slate-600 mt-0.5 uppercase tracking-widest font-semibold">Employer Portal</p>
            </div>

            <div className="px-4 py-4 border-b border-white/5 flex-shrink-0">
                <div className="flex items-center gap-3 px-2">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-500 flex items-center justify-center text-sm font-black text-white shrink-0">
                        {user?.name?.[0]?.toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                    </div>
                </div>
            </div>

            <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
                {btn("listings", "My Listings",
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/></svg>
                )}
                {btn("applications", "Applications",
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>,
                    appCounts.pending > 0 && (
                        <span className="ml-auto w-5 h-5 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-400 text-[10px] font-black flex items-center justify-center shrink-0">
                            {appCounts.pending}
                        </span>
                    )
                )}
                {btn("chats", "Chat",
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z"/></svg>,
                    chatUnread > 0 && (
                        <span className="ml-auto w-5 h-5 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-400 text-[10px] font-black flex items-center justify-center shrink-0">
                            {chatUnread}
                        </span>
                    )
                )}
            </nav>

            <div className="px-3 py-3 border-t border-white/5 space-y-0.5 shrink-0">
                <button onClick={() => { navigate('/profile'); setSidebarOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:text-slate-300 hover:bg-white/4 transition-all">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    My Profile
                </button>
                <button onClick={() => navigate('/')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:text-slate-300 hover:bg-white/4 transition-all">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                    Back to Home
                </button>
                <button onClick={logout}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:text-red-400 hover:bg-red-500/5 transition-all">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                    Log out
                </button>
            </div>
        </div>
    );
}

// ── Dashboard shell ───────────────────────────────────────────────────────────
export default function EmployerDashboard() {
    const { user, logout, getToken } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const [appCounts, setAppCounts]         = useState({ total:0, pending:0, approved:0, reviewed:0, shortlisted:0, rejected:0 });
    const [mounted, setMounted]             = useState(false);
    const [sidebarOpen, setSidebarOpen]     = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [chatUnread, setChatUnread]       = useState(0);

    const isOnChat = location.pathname.endsWith('/chats');

    const activeSection = location.pathname.endsWith('/applications')
        ? 'applications'
        : isOnChat ? 'chats' : 'listings';

    useEffect(() => { setTimeout(() => setMounted(true), 60); }, []);

    // ── GLOBAL socket listener — works from ANY page in the dashboard ─────────
    useEffect(() => {
        if (!user?.id) return;
        const sock = getSocket();
        sock.emit("join_room", user.id);

        const onMessage = (raw) => {
            // Only show dashboard-level notification if NOT already on chats page
            // (the chat page itself handles toasts when it's open)
            if (!location.pathname.endsWith('/chats')) {
                const id = Date.now() + Math.random();
                const toast = {
                    id,
                    senderId  : raw.senderId || raw.sender,
                    senderName: raw.senderName || "Applicant",
                    text      : raw.text || "Sent you a message",
                };
                setNotifications(prev => [...prev, toast]);
                setChatUnread(prev => prev + 1);
                playNotifSound();
                setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 5000);
            }
        };

        sock.on("receive_message", onMessage);
        return () => sock.off("receive_message", onMessage);
    }, [user?.id, location.pathname]);

    // Clear unread count when entering chats
    useEffect(() => { if (isOnChat) setChatUnread(0); }, [isOnChat]);

    const dismissNotification = useCallback((id) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    }, []);

    const openFromNotification = useCallback((n) => {
        navigate('/employer/dashboard/chats', { state: { chatUser: { _id: n.senderId, name: n.senderName } } });
    }, [navigate]);

    // Fetch app counts for badge
    useEffect(() => {
        fetch(`${API}/applications/employer`, { headers: { Authorization: `Bearer ${getToken()}` } })
            .then(r => r.json())
            .then(d => {
                const apps = Array.isArray(d) ? d : (d.applications || []);
                setAppCounts({
                    total:       apps.length,
                    pending:     apps.filter(a => (a.status || 'pending') === 'pending').length,
                    reviewed:    apps.filter(a => a.status === 'reviewed').length,
                    approved:    apps.filter(a => a.status === 'approved').length,
                    shortlisted: apps.filter(a => a.status === 'shortlisted').length,
                    rejected:    apps.filter(a => a.status === 'rejected').length,
                });
            })
            .catch(() => {});
    }, [getToken]);

    return (
        <>
            <style>{`
                @keyframes slideInRight {
                    from { opacity:0; transform:translateX(20px); }
                    to   { opacity:1; transform:translateX(0); }
                }
            `}</style>

            <NotificationToast
                notifications={notifications}
                onDismiss={dismissNotification}
                onOpen={openFromNotification}
            />

            <div
                className="h-screen bg-[#080C14] text-white flex overflow-hidden"
                style={{ opacity: mounted ? 1 : 0, transition: 'opacity 0.35s ease' }}
            >
                {/* Desktop sidebar — hidden when on chat (chat needs full width) */}
                {!isOnChat && (
                    <aside className="hidden lg:flex flex-col w-60 flex-shrink-0 border-r border-white/5 bg-[#090D18] h-screen overflow-hidden">
                        <EmployerSidebar user={user} appCounts={appCounts} chatUnread={chatUnread}
                            activeSection={activeSection} navigate={navigate} logout={logout} setSidebarOpen={setSidebarOpen} />
                    </aside>
                )}

                {/* Mobile sidebar overlay */}
                {sidebarOpen && !isOnChat && (
                    <div className="lg:hidden fixed inset-0 z-50 flex">
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
                        <aside className="relative z-10 w-60 bg-[#090D18] border-r border-white/5 h-full overflow-y-auto">
                            <EmployerSidebar user={user} appCounts={appCounts} chatUnread={chatUnread}
                                activeSection={activeSection} navigate={navigate} logout={logout} setSidebarOpen={setSidebarOpen} />
                        </aside>
                    </div>
                )}

                <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
                    {/* Mobile top bar — hidden on chat (chat has its own header with back btn) */}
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
                                <button onClick={() => navigate('/employer/dashboard/chats')}
                                    className="ml-auto flex items-center gap-1.5 bg-rose-500/15 border border-rose-500/30 text-rose-400 text-[11px] font-bold px-2.5 py-1 rounded-lg">
                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z"/></svg>
                                    {chatUnread}
                                </button>
                            )}
                        </div>
                    )}

                    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                        <Outlet />
                    </div>
                </main>
            </div>
        </>
    );
}