import { useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const SOCKET_SERVER = API.replace(/\/api$/, "");

// Singleton socket
let socket;
function getSocket() {
    if (!socket) socket = io(SOCKET_SERVER, { autoConnect: true });
    return socket;
}

// Notification sound
export function playNotifSound() {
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

// Toast component
function Toast({ notifications, onDismiss, onOpen }) {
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
                        <p className="text-[12px] font-bold text-white truncate">{n.senderName || "User"}</p>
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

// Hook to use notifications globally
export function useNotifications(userId) {
    const [notifications, setNotifications] = useState([]);

    useEffect(() => {
        if (!userId) return;
        
        const sock = getSocket();
        sock.emit("join_room", userId);

        const onMessage = (raw) => {
            const id = Date.now() + Math.random();
            setNotifications(prev => [...prev, {
                id,
                senderId  : raw.senderId || raw.sender,
                senderName: raw.senderName || "User",
                text      : raw.text || "Sent you a message",
                avatar    : raw.senderAvatar || null,
            }]);
            playNotifSound();
            setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 5000);
        };

        sock.on("receive_message", onMessage);
        return () => sock.off("receive_message", onMessage);
    }, [userId]);

    const dismissNotif = useCallback((id) => setNotifications(prev => prev.filter(n => n.id !== id)), []);
    const openNotif    = useCallback((notif) => notif, []);

    return { notifications, dismissNotif, openNotif };
}

// Component to render toast + style
export function NotificationProvider({ notifications, onDismiss, onOpen }) {
    return (
        <>
            <style>{`
                @keyframes slideInRight {
                    from { opacity:0; transform:translateX(20px); }
                    to   { opacity:1; transform:translateX(0); }
                }
            `}</style>
            <Toast notifications={notifications} onDismiss={onDismiss} onOpen={onOpen} />
        </>
    );
}
