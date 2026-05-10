import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../../context/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
const SOCKET_SERVER = API_BASE_URL.replace(/\/api$/, "");

// ── Singleton socket ─────────────────────────────────────────────────────────
let socket;
function getSocket() {
    if (!socket) socket = io(SOCKET_SERVER, { autoConnect: true });
    return socket;
}

// ── LocalStorage helpers ─────────────────────────────────────────────────────
const STORAGE_KEY = "employer_conversations";
function loadStored() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
    catch { return []; }
}
function saveStored(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch {}
}

// ── Message normalizer ───────────────────────────────────────────────────────
// Handles { sender: ObjectId }, { sender: {_id} }, { senderId: "string" }
function normalizeMsg(m) {
    const raw = m.senderId ?? m.sender;
    const senderId = raw
        ? (typeof raw === "object" ? String(raw._id ?? raw) : String(raw))
        : "";
    return { ...m, senderId };
}

// ── Notification sound (Web Audio API — no file needed) ──────────────────────
function playNotifSound() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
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

// ── Avatar color pool ────────────────────────────────────────────────────────
const COLORS = ["bg-violet-500","bg-emerald-500","bg-amber-500","bg-rose-500","bg-sky-500","bg-indigo-500"];
function avatarColor(id) {
    return COLORS[id ? id.charCodeAt(id.length - 1) % COLORS.length : 0];
}
function initials(name) {
    if (!name) return "?";
    return name.split(" ").map(n => n[0]).slice(0,2).join("").toUpperCase();
}

// ── Toast component ──────────────────────────────────────────────────────────
function Toast({ toasts, onDismiss }) {
    if (!toasts.length) return null;
    return (
        <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 w-72 pointer-events-none">
            {toasts.map(t => (
                <div key={t.id} className="pointer-events-auto bg-[#0f1728] border border-violet-500/40 rounded-2xl shadow-2xl shadow-black/70 p-3.5 flex items-center gap-3"
                    style={{ animation: 'slideInRight 0.3s ease' }}>
                    <div className="w-8 h-8 rounded-xl bg-violet-500/25 flex items-center justify-center text-xs font-bold text-violet-300 flex-shrink-0">
                        {t.name?.[0]?.toUpperCase() || "?"}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-bold text-white truncate">{t.name}</p>
                        <p className="text-[10px] text-slate-400 truncate">{t.text}</p>
                    </div>
                    <button onClick={() => onDismiss(t.id)} className="text-slate-600 hover:text-slate-300 text-sm flex-shrink-0 leading-none">✕</button>
                </div>
            ))}
        </div>
    );
}

// ════════════════════════════════════════════════════════════════════════════
export default function EmployerChat() {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, getToken } = useAuth();

    const [activeChat, setActiveChat]         = useState(null);
    const [messages, setMessages]             = useState([]);
    // CRITICAL: text is a plain state string — no sub-components read it, so no remount
    const [text, setText]                     = useState("");
    const [conversations, setConversations]   = useState(loadStored);
    const [unread, setUnread]                 = useState({});
    const [sending, setSending]               = useState(false);
    const [toasts, setToasts]                 = useState([]);
    const [mobileView, setMobileView]         = useState("list"); // "list" | "chat"

    const scrollRef      = useRef();
    const inputRef       = useRef();             // keep focus manually
    const activeChatRef  = useRef(activeChat);

    // Always keep ref in sync — used inside socket callback (avoids stale closure)
    useEffect(() => { activeChatRef.current = activeChat; }, [activeChat]);

    const myId = String(user?.id || "");

    // ── Helper: add a toast ──────────────────────────────────────────────────
    function pushToast(name, text) {
        const id = Date.now() + Math.random();
        setToasts(prev => [...prev, { id, name, text }]);
        playNotifSound();
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 5000);
    }
    function dismissToast(id) { setToasts(prev => prev.filter(t => t.id !== id)); }

    // ── Socket ───────────────────────────────────────────────────────────────
    useEffect(() => {
        if (!user?.id) return;
        const sock = getSocket();
        sock.emit("join_room", user.id);

        const onMessage = (raw) => {
            const msg     = normalizeMsg(raw);
            const current = activeChatRef.current;

            if (current && msg.senderId === String(current._id)) {
                setMessages(prev => [...prev, msg]);
            } else {
                setUnread(prev => ({ ...prev, [msg.senderId]: (prev[msg.senderId] || 0) + 1 }));
                setConversations(prev => {
                    if (prev.find(s => String(s._id) === msg.senderId)) return prev;
                    const entry = { _id: msg.senderId, name: raw.senderName || "Applicant", email: "" };
                    const updated = [...prev, entry];
                    saveStored(updated);
                    return updated;
                });
                pushToast(raw.senderName || "Applicant", raw.text || "Sent a message");
            }
        };

        sock.on("receive_message", onMessage);
        return () => sock.off("receive_message", onMessage);
    }, [user?.id]); // only re-run if user changes, NOT on every render

    // ── Fetch applicants from jobs ───────────────────────────────────────────
    useEffect(() => {
        if (!user?.id) return;
        const fetch_ = async () => {
            try {
                const res  = await fetch(`${API_BASE_URL}/applications/employer`, {
                    headers: { Authorization: `Bearer ${getToken()}` }
                });
                const data = await res.json();
                if (data.success && data.applications) {
                    const seekers = data.applications
                        .map(a => a.applicant || a.seeker || a.user)
                        .filter(s => s?._id);
                    const unique = Array.from(new Map(seekers.map(s => [String(s._id), s])).values());
                    setConversations(prev => {
                        const merged = [...unique];
                        prev.forEach(p => { if (!merged.find(m => String(m._id) === String(p._id))) merged.push(p); });
                        saveStored(merged);
                        return merged;
                    });
                }
            } catch {}
        };
        fetch_();
    }, [user?.id, getToken]);

    // ── Load from route state (coming from Applications page) ────────────────
    useEffect(() => {
        const chatUser = location.state?.chatUser;
        if (!chatUser?._id) return;

        setConversations(prev => {
            if (prev.find(s => String(s._id) === String(chatUser._id))) return prev;
            const updated = [...prev, chatUser];
            saveStored(updated);
            return updated;
        });

        (async () => {
            setActiveChat(chatUser);
            setMobileView("chat");
            setUnread(prev => { const n = { ...prev }; delete n[String(chatUser._id)]; return n; });
            try {
                const res  = await fetch(`${API_BASE_URL}/chat/history/${chatUser._id}`, {
                    headers: { Authorization: `Bearer ${getToken()}` }
                });
                const data = await res.json();
                if (data.success) setMessages(data.messages.map(normalizeMsg));
            } catch {}
        })();
    }, [location.state, getToken]);

    // ── Select conversation ──────────────────────────────────────────────────
    async function selectChat(seeker) {
        setActiveChat(seeker);
        setMobileView("chat");
        setMessages([]);
        setUnread(prev => { const n = { ...prev }; delete n[String(seeker._id)]; return n; });
        try {
            const res  = await fetch(`${API_BASE_URL}/chat/history/${seeker._id}`, {
                headers: { Authorization: `Bearer ${getToken()}` }
            });
            const data = await res.json();
            if (data.success) setMessages(data.messages.map(normalizeMsg));
        } catch {}
        // Refocus input after selecting (small delay for render)
        setTimeout(() => inputRef.current?.focus(), 100);
    }

    // ── Send message ─────────────────────────────────────────────────────────
    async function handleSend(e) {
        e.preventDefault();
        const trimmed = text.trim();
        if (!trimmed || !activeChat || sending) return;
        setSending(true);

        const msgData = normalizeMsg({
            senderId  : user.id,
            receiverId: activeChat._id,
            text      : trimmed,
            timestamp : new Date(),
        });

        getSocket().emit("send_message", msgData);
        setMessages(prev => [...prev, msgData]);
        setText("");
        inputRef.current?.focus();

        try {
            await fetch(`${API_BASE_URL}/chat/send`, {
                method : "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
                body   : JSON.stringify({ receiverId: activeChat._id, text: trimmed }),
            });
        } catch {}
        setSending(false);
    }

    // ── Auto-scroll ──────────────────────────────────────────────────────────
    useEffect(() => { scrollRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

    const isMyMessage = (m) => String(m.senderId) === myId;
    const formatTime  = (ts) => {
        if (!ts) return "";
        try { return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }
        catch { return ""; }
    };
    const totalUnread = Object.values(unread).reduce((a, b) => a + b, 0);

    // ════════════════════════════════════════════════════════════════════════
    // RENDER — everything inline (no sub-components) to prevent remount/focus loss
    // ════════════════════════════════════════════════════════════════════════
    return (
        <>
            <style>{`
                @keyframes slideInRight {
                    from { opacity:0; transform:translateX(24px); }
                    to   { opacity:1; transform:translateX(0); }
                }
            `}</style>

            <Toast toasts={toasts} onDismiss={dismissToast} />

            <div className="flex h-full w-full overflow-hidden text-white bg-[#080d1a]" style={{ fontFamily:"'DM Sans',sans-serif" }}>

                {/* ════════ SIDEBAR (desktop always visible, mobile shows when mobileView=list) ════ */}
                <aside className={`
                    flex-col w-full lg:w-[280px] flex-shrink-0 border-r border-white/5 bg-[#080d1a]
                    ${mobileView === "list" ? "flex" : "hidden"} lg:flex
                `}>
                    {/* Header */}
                    <div className="px-4 pt-5 pb-3 border-b border-white/5 flex items-center gap-3 flex-shrink-0">
                        <button
                            onClick={() => navigate('/employer/dashboard/applications')}
                            className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 flex items-center justify-center flex-shrink-0 transition-all"
                            title="Back to Applications"
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
                        </button>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                                <h2 className="text-[13px] font-bold text-white">Applicants</h2>
                                {totalUnread > 0 && (
                                    <span className="bg-rose-500 text-white text-[9px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-1">
                                        {totalUnread}
                                    </span>
                                )}
                            </div>
                            <p className="text-[9px] text-slate-600 uppercase tracking-widest">Chat inbox</p>
                        </div>
                    </div>

                    {/* Search (visual only) */}
                    <div className="px-3 py-2.5 flex-shrink-0">
                        <div className="flex items-center gap-2 bg-white/5 rounded-xl px-3 py-2 border border-white/5">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                            <span className="text-[11px] text-slate-600">Search applicants…</span>
                        </div>
                    </div>

                    {/* Conversation list */}
                    <div className="flex-1 overflow-y-auto">
                        {conversations.length > 0 ? conversations.map(seeker => {
                            const isActive = String(activeChat?._id) === String(seeker._id);
                            const badge    = unread[String(seeker._id)] || 0;
                            const color    = isActive ? "bg-violet-500" : avatarColor(String(seeker._id));
                            return (
                                <div
                                    key={seeker._id}
                                    onClick={() => selectChat(seeker)}
                                    className={`flex items-center gap-3 px-4 py-3.5 cursor-pointer transition-all duration-150 border-b border-white/[0.04] border-r-[3px] ${isActive ? "bg-violet-500/10 border-violet-500" : "hover:bg-white/[0.04] border-transparent"}`}
                                >
                                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-[11px] font-bold flex-shrink-0 text-white ${color} ${isActive ? "shadow-lg shadow-violet-500/30" : "opacity-90"}`}>
                                        {initials(seeker.name)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <p className={`text-[13px] font-semibold truncate ${isActive ? "text-white" : "text-slate-200"}`}>{seeker.name}</p>
                                            {badge > 0 && (
                                                <span className="ml-2 bg-rose-500 text-white text-[9px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 animate-pulse">{badge}</span>
                                            )}
                                        </div>
                                        <p className="text-[10px] text-slate-500 truncate mt-0.5">{seeker.email}</p>
                                    </div>
                                </div>
                            );
                        }) : (
                            <div className="flex flex-col items-center justify-center p-8 mt-8 text-center">
                                <span className="text-4xl mb-3">👥</span>
                                <p className="text-xs text-slate-500 font-medium">No applicants yet</p>
                                <p className="text-[10px] text-slate-600 mt-1">Applicants appear once they apply to your jobs</p>
                            </div>
                        )}
                    </div>
                </aside>

                {/* ════════ CHAT PANEL ════════════════════════════════════════════════════ */}
                <div className={`
                    flex-col flex-1 min-w-0 overflow-hidden relative bg-[#0a0f1e]
                    ${mobileView === "chat" ? "flex" : "hidden"} lg:flex
                `}>
                    {/* Subtle grid background */}
                    <div className="absolute inset-0 opacity-[0.025] pointer-events-none"
                        style={{ backgroundImage:"linear-gradient(#334155 1px,transparent 1px),linear-gradient(90deg,#334155 1px,transparent 1px)", backgroundSize:"40px 40px" }}
                    />

                    {activeChat ? (
                        <>
                            {/* Chat header */}
                            <div className="relative z-10 px-4 py-3.5 border-b border-white/5 bg-[#080d1a]/90 backdrop-blur-md flex items-center gap-3 flex-shrink-0">
                                {/* Mobile: back to list */}
                                <button
                                    onClick={() => setMobileView("list")}
                                    className="lg:hidden w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center flex-shrink-0 border border-white/5"
                                >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
                                </button>

                                {/* Avatar - clickable for profile */}
                                <button
                                    onClick={() => navigate(`/public-profile/${activeChat._id}`)}
                                    className="relative flex-shrink-0 hover:opacity-80 transition-opacity rounded-xl overflow-hidden"
                                >
                                    <div className="w-9 h-9 rounded-xl bg-violet-500 flex items-center justify-center text-xs font-bold shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 transition-shadow">
                                        {initials(activeChat.name)}
                                    </div>
                                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-[#080d1a]" />
                                </button>

                                {/* Name - clickable for profile */}
                                <button
                                    onClick={() => navigate(`/public-profile/${activeChat._id}`)}
                                    className="flex-1 min-w-0 text-left hover:opacity-80 transition-opacity"
                                >
                                    <h3 className="font-bold text-[13px] leading-none text-white truncate">{activeChat.name}</h3>
                                    <p className="text-[10px] text-emerald-400 mt-0.5 flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full inline-block animate-pulse" />
                                        Active now
                                    </p>
                                </button>

                                {/* Desktop: back to applications */}
                                <button
                                    onClick={() => navigate('/employer/dashboard/applications')}
                                    className="hidden lg:flex items-center gap-1.5 text-[11px] font-medium text-slate-500 hover:text-slate-200 bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg border border-white/5 transition-all"
                                >
                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
                                    Applications
                                </button>
                            </div>

                            {/* Messages */}
                            <div className="relative z-10 flex-1 overflow-y-auto px-4 py-5 space-y-3">
                                {messages.map((m, i) => {
                                    const mine       = isMyMessage(m);
                                    const ts         = formatTime(m.timestamp || m.createdAt);
                                    const prevMine   = i > 0 ? isMyMessage(messages[i-1]) : null;
                                    const showAvatar = !mine && (i === 0 || prevMine === true);
                                    const jobInfo    = m.jobContext;
                                    const jobTitle   = typeof jobInfo === 'object' ? jobInfo?.title : null;
                                    return (
                                        <div key={i} className={`flex items-end gap-2 ${mine ? "flex-row-reverse" : "flex-row"}`}>
                                            {!mine && (
                                                <div className={`w-7 h-7 rounded-xl flex-shrink-0 flex items-center justify-center text-[10px] font-bold ${showAvatar ? "opacity-100 bg-violet-500/40 text-violet-200" : "opacity-0"}`}>
                                                    {activeChat.name?.[0]?.toUpperCase()}
                                                </div>
                                            )}
                                            <div className={`flex flex-col gap-1 max-w-[78%] sm:max-w-[65%] ${mine ? "items-end" : "items-start"}`}>
                                                {jobTitle && !mine && (
                                                    <div className="text-[10px] px-2.5 py-1 rounded-full bg-violet-500/20 border border-violet-500/30 text-violet-300 font-medium">
                                                        📋 {jobTitle}
                                                    </div>
                                                )}
                                                <div className={`px-4 py-2.5 text-[13px] leading-relaxed break-words ${mine ? "bg-violet-500 text-white rounded-2xl rounded-tr-sm shadow-lg shadow-violet-500/20" : "bg-[#131929] text-slate-200 rounded-2xl rounded-tl-sm border border-white/5"}`}>
                                                    {m.text}
                                                </div>
                                                {ts && <span className="text-[9px] text-slate-600 px-1">{ts}</span>}
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={scrollRef} />
                            </div>

                            {/* Input — NOT a <form> to avoid accidental submit, use onKeyDown */}
                            <div className="relative z-10 px-4 py-3.5 bg-[#080d1a] border-t border-white/5 flex-shrink-0">
                                <div className="flex items-center gap-2 bg-[#0f1628] border border-white/10 rounded-2xl px-4 py-2 focus-within:border-violet-500/40 transition-all">
                                    <input
                                        ref={inputRef}
                                        value={text}
                                        onChange={(e) => setText(e.target.value)}
                                        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(e); } }}
                                        placeholder="Write a message…"
                                        className="flex-1 bg-transparent text-[13px] text-white placeholder:text-slate-600 outline-none py-1"
                                        autoComplete="off"
                                    />
                                    <button
                                        onClick={handleSend}
                                        disabled={!text.trim() || sending}
                                        className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${text.trim() ? "bg-violet-500 hover:bg-violet-400 shadow-md shadow-violet-500/30" : "bg-white/5 text-slate-600 cursor-not-allowed"}`}
                                    >
                                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                            <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                                        </svg>
                                    </button>
                                </div>
                                <p className="text-center text-[9px] text-slate-700 mt-1.5">Enter to send · Shift+Enter for new line</p>
                            </div>
                        </>
                    ) : (
                        /* Empty state */
                        <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center">
                            <div className="w-16 h-16 rounded-[22px] bg-white/5 border border-white/5 flex items-center justify-center">
                                <span className="text-3xl">💬</span>
                            </div>
                            <div>
                                <h2 className="text-sm font-bold text-slate-300">Select an applicant</h2>
                                <p className="text-[11px] text-slate-600 mt-1 max-w-[200px]">Choose someone from the list to start chatting</p>
                            </div>
                            {/* Mobile: show list button */}
                            <button
                                onClick={() => setMobileView("list")}
                                className="lg:hidden flex items-center gap-2 text-[11px] font-medium text-violet-400 hover:text-violet-300 bg-violet-500/10 border border-violet-500/20 px-4 py-2 rounded-xl transition-all"
                            >
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
                                View applicants
                            </button>
                            <button
                                onClick={() => navigate('/employer/dashboard/applications')}
                                className="flex items-center gap-1.5 text-[11px] text-slate-500 hover:text-slate-300 transition-colors"
                            >
                                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
                                Back to Applications
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}