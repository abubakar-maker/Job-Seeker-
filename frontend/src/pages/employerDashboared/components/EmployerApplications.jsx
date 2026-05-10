import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from "../../../context/AuthContext";
import { Spinner, StatCard, StatusBadge, STATUS_OPTIONS, STATUS_STYLES } from './shared';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';const noop = () => {};
// ─── StatusDropdown ───────────────────────────────────────────────────────────
function StatusDropdown({ current, onChange, loading }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)} disabled={loading}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-white/8 hover:border-white/20 text-slate-400 hover:text-white text-xs font-semibold transition-all disabled:opacity-40 bg-[#080C14] whitespace-nowrap"
      >
        {loading ? (
          <Spinner size="sm" />
        ) : (
          <>
            Update Status
            <svg
              width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full mt-1.5 z-20 w-40 bg-[#0D1220] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
            {STATUS_OPTIONS.map(s => {
              const style = STATUS_STYLES[s];
              return (
                <button
                  key={s}
                  onMouseDown={() => { onChange(s); setOpen(false); }}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold transition-colors hover:bg-white/5 ${s === current ? style.text : 'text-slate-400'}`}
                >
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${style.dot} ${s === current ? 'opacity-100' : 'opacity-30'}`} />
                  {style.label}
                  {s === current && (
                    <svg className="ml-auto" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// ─── ApplicationCard ──────────────────────────────────────────────────────────
function ApplicationCard({ app, onStatusChange }) {
  const [expanded, setExpanded] = useState(false);
  const [updating, setUpdating] = useState(false);
  const { getToken } = useAuth();
  const navigate = useNavigate();
  const applied = new Date(app.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  async function handleStatusChange(newStatus) {
    if (newStatus === app.status) return;
    setUpdating(true);
    try {
      const res = await fetch(`${API}/applications/${app._id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success !== false) onStatusChange(app._id, newStatus);
    } catch (err) { console.error('Status update failed:', err); }
    finally { setUpdating(false); }
  }

  const initials = (app.applicant?.name || '?').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const GRADS = [
    'from-sky-500 to-blue-600',
    'from-violet-500 to-purple-600',
    'from-emerald-500 to-teal-600',
    'from-rose-500 to-pink-600',
    'from-amber-500 to-orange-600',
  ];
  const gradColor = GRADS[(app.applicant?.name?.charCodeAt(0) || 0) % GRADS.length];

  return (
    <div className={`bg-[#0D1220] border rounded-2xl transition-all duration-200 ${expanded ? 'border-sky-500/20' : 'border-white/5 hover:border-white/10'}`}>
      <div className="p-4 sm:p-5">
        <div className="flex items-start gap-3 sm:gap-4">

          {/* Avatar */}
          <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br ${gradColor} flex items-center justify-center text-white font-black text-sm flex-shrink-0 shadow-lg`}>
            {initials}
          </div>

          <div className="flex-1 min-w-0">
            {/* Name + status */}
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="min-w-0">
                <h3 className="font-bold text-white text-sm leading-tight truncate">{app.applicant?.name || 'Unknown Applicant'}</h3>
                <p className="text-sky-400/80 text-xs font-medium mt-0.5 truncate">{app.applicant?.email || '—'}</p>
              </div>
              <StatusBadge status={app.status || 'pending'} />
            </div>

            {/* Meta */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
              <span className="flex items-center gap-1 text-[11px] text-slate-500">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-shrink-0">
                  <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/>
                </svg>
                <span className="truncate max-w-[140px]">{app.job?.title || 'Unknown Position'}</span>
              </span>
              <span className="flex items-center gap-1 text-[11px] text-slate-500">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-shrink-0">
                  <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                </svg>
                {applied}
              </span>
              {app.resumeLink && (
                <a
                  href={app.resumeLink} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1 text-[11px] text-sky-400 hover:text-sky-300 font-semibold transition-colors"
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-shrink-0">
                    <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/>
                    <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>
                  </svg>
                  Resume Link
                </a>
              )}
            </div>

            {/* Uploaded CV files */}
            {app.resumeFiles?.length > 0 && (
              <div className="mt-3 space-y-3">
                <p className="text-[11px] uppercase tracking-widest text-slate-500 font-semibold">Uploaded CV</p>
                <div className="grid gap-3">
                  {app.resumeFiles.map((file, index) => {
                    const isString = typeof file === 'string';
                    const type = isString ? (file.startsWith('data:') ? 'image' : 'text') : file.type;
                    const name = isString ? `Resume ${index + 1}` : file.name || `Resume ${index + 1}`;
                    const content = isString ? file : file.content;
                    return (
                      <div key={index} className="rounded-xl border border-white/10 bg-[#080C14] p-3">
                        <div className="flex items-center justify-between gap-3 mb-2">
                          <p className="text-xs text-slate-400 font-semibold truncate">{name}</p>
                          <span className="text-[10px] text-slate-500 uppercase flex-shrink-0">{type === 'image' ? 'Image' : 'Text'}</span>
                        </div>
                        {type === 'image' ? (
                          <img src={content} alt={name} className="h-28 w-full rounded-xl object-cover border border-white/10" />
                        ) : (
                          <pre className="max-h-28 overflow-y-auto text-[11px] text-slate-300 leading-relaxed whitespace-pre-wrap">
                            {content?.slice(0, 800) || 'No preview available'}{content?.length > 800 ? '…' : ''}
                          </pre>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Cover letter */}
            {app.coverLetter && (
              <p className={`text-slate-500 text-xs mt-2 leading-relaxed break-words ${expanded ? '' : 'line-clamp-2'}`}>
                {app.coverLetter}
              </p>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <StatusDropdown current={app.status || 'pending'} onChange={handleStatusChange} loading={updating} />
              <button
                onClick={() => navigate('/employer/dashboard/chats', { state: { chatUser: app.applicant } })}
                className="text-slate-300 bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors"
              >
                Message candidate
              </button>
              {app.coverLetter && (
                <button
                  onClick={() => setExpanded(e => !e)}
                  className="flex items-center gap-1.5 px-3 py-1.5 border border-white/8 hover:border-white/20 text-slate-400 hover:text-white text-xs font-semibold rounded-xl transition-all whitespace-nowrap"
                >
                  {expanded ? 'Show less' : 'Read cover letter'}
                  <svg
                    width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    style={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── EmployerApplications (main export) ──────────────────────────────────────
export default function EmployerApplications({ onCountChange = noop }) {
  const { getToken } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  function countMetrics(apps) {
    return {
      total: apps.length,
      pending:     apps.filter(a => (a.status || 'pending') === 'pending').length,
      reviewed:    apps.filter(a => a.status === 'reviewed').length,
      approved:    apps.filter(a => a.status === 'approved').length,
      shortlisted: apps.filter(a => a.status === 'shortlisted').length,
      rejected:    apps.filter(a => a.status === 'rejected').length,
    };
  }

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/applications/employer`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      const apps = Array.isArray(data) ? data : (data.applications || []);
      setApplications(apps);
      onCountChange(countMetrics(apps));
    } catch {
      setApplications([]);
      onCountChange(countMetrics([]));
    } finally {
      setLoading(false);
    }
  }, [getToken, onCountChange]);

  useEffect(() => { fetchApplications(); }, [fetchApplications]);

  function handleStatusChange(appId, newStatus) {
    setApplications(prev => {
      const next = prev.map(a => a._id === appId ? { ...a, status: newStatus } : a);
      onCountChange(countMetrics(next));
      return next;
    });
  }

  const counts = countMetrics(applications);

  const filtered = applications.filter(a => {
    const matchFilter = filter === 'all' || (a.status || 'pending') === filter;
    const q = search.toLowerCase();
    const matchSearch = !q
      || a.applicant?.name?.toLowerCase().includes(q)
      || a.applicant?.email?.toLowerCase().includes(q)
      || a.job?.title?.toLowerCase().includes(q);
    return matchFilter && matchSearch;
  });

  const FILTER_TABS = [
    { key: 'all',         label: 'All' },
    { key: 'pending',     label: 'Pending' },
    { key: 'reviewed',    label: 'Reviewed' },
    { key: 'approved',    label: 'Approved' },
    { key: 'shortlisted', label: 'Shortlisted' },
    { key: 'rejected',    label: 'Rejected' },
  ];

  return (
    <>
      {/* Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between px-4 sm:px-5 lg:px-8 py-4 border-b border-white/5 bg-[#080C14]/90 backdrop-blur-md">
        <div className="min-w-0">
          <h1 className="text-sm font-black text-white tracking-tight">Applications</h1>
          <p className="text-[11px] text-slate-600">{applications.length} total · {counts.pending} pending review</p>
        </div>
        <button
          onClick={fetchApplications}
          className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-xs text-slate-500 hover:text-slate-300 border border-white/5 hover:border-white/15 rounded-xl transition-all flex-shrink-0"
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
          </svg>
          Refresh
        </button>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 lg:px-8 py-5 sm:py-7">

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6 sm:mb-8">
          <StatCard label="Total Applications" value={counts.total}       icon="📨" color="bg-sky-500/15 text-sky-300" />
          <StatCard label="Pending Review"     value={counts.pending}     icon="⏳" color="bg-amber-500/15 text-amber-300" />
          <StatCard label="Shortlisted"        value={counts.shortlisted} icon="⭐" color="bg-emerald-500/15 text-emerald-300" />
          <StatCard label="Rejected"           value={counts.rejected}    icon="❌" color="bg-red-500/15 text-red-300" />
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search applicant, email, or job title..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0D1220] border border-white/8 hover:border-white/15 focus:border-sky-500 focus:shadow-[0_0_0_3px_rgba(14,165,233,0.1)] text-white text-sm outline-none transition-all placeholder:text-slate-600"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          )}
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 mb-5 overflow-x-auto pb-1 scrollbar-hide">
          {FILTER_TABS.map(tab => (
            <button
              key={tab.key} onClick={() => setFilter(tab.key)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap flex-shrink-0 ${
                filter === tab.key
                  ? 'bg-sky-500 border-sky-500 text-white shadow-lg shadow-sky-500/20'
                  : 'border-white/8 text-slate-500 hover:border-white/20 hover:text-slate-300 bg-[#0D1220]'
              }`}
            >
              {tab.label}
              <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${filter === tab.key ? 'bg-white/20 text-white' : 'bg-white/5 text-slate-500'}`}>
                {counts[tab.key]}
              </span>
            </button>
          ))}
        </div>

        {/* Result count */}
        {!loading && (
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs text-slate-600">
              {filtered.length === applications.length
                ? `${applications.length} applications`
                : `${filtered.length} of ${applications.length}`}
              {search && <span> for "<span className="text-slate-400">{search}</span>"</span>}
            </p>
            {(search || filter !== 'all') && (
              <button onClick={() => { setSearch(''); setFilter('all'); }} className="text-xs text-sky-400 hover:text-sky-300 transition-colors">
                Clear
              </button>
            )}
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Spinner />
            <p className="text-slate-600 text-sm">Loading applications...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-white/3 border border-white/5 flex items-center justify-center text-2xl">
              {search ? '🔍' : '📭'}
            </div>
            <div>
              <p className="text-white font-bold text-sm">{search ? `No results for "${search}"` : 'No applications yet'}</p>
              <p className="text-slate-500 text-xs mt-1 max-w-xs">{search ? 'Try different keywords.' : "Once candidates apply, they'll show up here."}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(app => (
              <ApplicationCard key={app._id} app={app} onStatusChange={handleStatusChange} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}