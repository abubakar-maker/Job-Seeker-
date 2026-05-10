import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { NotificationProvider, useNotifications } from '../components/NotificationToast';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

const JOB_TYPES = ['All', 'Remote', 'On-site', 'Hybrid'];

// Normalize workType so both "Remote" and "remote" match
function getWorkType(job) {
  if (job.workType) return job.workType;
  const loc = (job.location || '').toLowerCase();
  if (loc.includes('remote')) return 'Remote';
  return 'On-site';
}

function Spinner({ size = 'md' }) {
  const s = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  return (
    <svg className={`animate-spin ${s}`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

// ── Apply Modal ───────────────────────────────────────────────────────────────
function ApplyModal({ job, onClose, onSuccess }) {
  const { getToken } = useAuth();
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeLink, setResumeLink] = useState('');
  const [resumeFiles, setResumeFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!coverLetter.trim()) { setError('Cover letter is required.'); return; }
    if (coverLetter.trim().length < 50) { setError('Cover letter must be at least 50 characters.'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API}/applications/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ jobId: job._id, coverLetter, resumeLink, resumeFiles }),
      });
      const data = await res.json();
      if (res.ok && data.success !== false) { onSuccess(job._id); onClose(); }
      else setError(data.message || `Error ${res.status}`);
    } catch { setError('Cannot reach server.'); }
    finally { setLoading(false); }
  }

  const charCount = coverLetter.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg bg-[#0D1220] border border-white/10 rounded-2xl shadow-2xl flex flex-col max-h-[92vh]"
        style={{ animation: 'fadeUp 0.2s ease' }}>
        <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}`}</style>

        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-white/[0.06] flex-shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white font-black text-sm flex-shrink-0">
                {(job.company || '?')[0].toUpperCase()}
              </div>
              <div>
                <h2 className="text-base font-black text-white leading-tight">{job.title}</h2>
                <p className="text-xs text-sky-400/80 font-medium">{job.company} · {job.location}</p>
              </div>
            </div>
            <button onClick={onClose} className="w-7 h-7 rounded-lg border border-white/[0.08] hover:border-white/20 flex items-center justify-center text-slate-500 hover:text-white transition-all flex-shrink-0">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          {job.salary && (
            <div className="mt-3 flex items-center gap-1.5 flex-wrap">
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">{job.salary}</span>
              <span className="px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs font-semibold">{getWorkType(job)}</span>
            </div>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            {error && (
              <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                <svg className="w-4 h-4 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                {error}
              </div>
            )}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] text-slate-400 uppercase tracking-widest font-bold">
                  Cover Letter<span className="text-sky-400 ml-0.5">*</span>
                </label>
                <span className={`text-[11px] font-medium transition-colors ${charCount < 50 ? 'text-slate-600' : 'text-emerald-400'}`}>
                  {charCount} chars {charCount < 50 ? `(${50 - charCount} more)` : '✓'}
                </span>
              </div>
              <textarea rows={7} value={coverLetter} onChange={e => setCoverLetter(e.target.value)}
                placeholder={`Hi, I'm applying for the ${job.title} position at ${job.company}...\n\nTell the employer why you're a great fit.`}
                className="w-full px-4 py-3 rounded-xl bg-[#080C14] border border-white/[0.08] hover:border-white/[0.15] focus:border-sky-500 focus:shadow-[0_0_0_3px_rgba(14,165,233,0.1)] text-white text-sm outline-none transition-all resize-none placeholder:text-slate-700 leading-relaxed" />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 uppercase tracking-widest font-bold mb-1.5">
                Resume / Portfolio Link <span className="text-slate-600 normal-case tracking-normal font-normal">(optional)</span>
              </label>
              <div className="relative">
                <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>
                <input type="url" value={resumeLink} onChange={e => setResumeLink(e.target.value)} placeholder="https://linkedin.com/in/yourname"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#080C14] border border-white/[0.08] hover:border-white/[0.15] focus:border-sky-500 focus:shadow-[0_0_0_3px_rgba(14,165,233,0.1)] text-white text-sm outline-none transition-all placeholder:text-slate-700" />
              </div>
            </div>
            <div className="space-y-3 px-4 py-4 rounded-xl bg-white/[0.02] border border-white/[0.05]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] text-slate-400 uppercase tracking-widest font-bold">Upload CV files</p>
                  <p className="text-[11px] text-slate-500 mt-1">Add up to 3 resume files: image or plain text.</p>
                </div>
                <span className="text-[11px] text-slate-500 tracking-[0.15em] uppercase">{resumeFiles.length}/3</span>
              </div>
              <label className="relative cursor-pointer block rounded-2xl border border-dashed border-white/10 bg-slate-950/70 px-4 py-4 text-center hover:border-sky-500/30 transition-all">
                <input type="file" accept="image/*,.txt" multiple onChange={async (e) => {
                  const files = Array.from(e.target.files || []).slice(0, 3);
                  const results = [];
                  for (const file of files) {
                    if (file.type.startsWith('image/')) {
                      results.push(await new Promise((resolve) => {
                        const reader = new FileReader();
                        reader.onload = () => resolve({ type: 'image', name: file.name, content: reader.result });
                        reader.readAsDataURL(file);
                      }));
                    } else if (file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt')) {
                      results.push(await new Promise((resolve) => {
                        const reader = new FileReader();
                        reader.onload = () => resolve({ type: 'text', name: file.name, content: reader.result });
                        reader.readAsText(file);
                      }));
                    }
                  }
                  setResumeFiles(results);
                }} className="sr-only" />
                <div className="text-slate-500 text-sm font-medium">Choose files</div>
                <div className="text-[11px] text-slate-600 mt-1">PNG, JPG, JPEG or TXT</div>
              </label>
              {resumeFiles.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {resumeFiles.map((file, index) => (
                    <div key={index} className="rounded-2xl overflow-hidden border border-white/10 bg-[#0D1220] p-3">
                      {file.type === 'image' ? (
                        <img src={file.content} alt={`Resume preview ${index + 1}`} className="h-24 w-full rounded-xl object-cover" />
                      ) : (
                        <div className="rounded-xl bg-[#080C14] border border-white/10 p-3 text-[11px] text-slate-300 leading-relaxed max-h-28 overflow-y-auto whitespace-pre-wrap">
                          <p className="font-semibold text-slate-200 mb-2 truncate">{file.name}</p>
                          {file.content.slice(0, 280)}{file.content.length > 280 ? '…' : ''}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
              <p className="text-[11px] text-slate-500 font-bold uppercase tracking-widest mb-2">💡 Tips</p>
              {['Mention skills matching the job requirements', 'Keep it concise — 2-3 short paragraphs', 'Show enthusiasm for the company and role'].map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-slate-600 mt-1">
                  <span className="text-sky-600 flex-shrink-0 mt-0.5">→</span>{tip}
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-3 px-6 py-4 border-t border-white/[0.05] flex-shrink-0">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-white/[0.08] hover:border-white/20 text-slate-400 hover:text-white text-sm font-semibold transition-all">Cancel</button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-sky-500/20 active:scale-[0.98] flex items-center justify-center gap-2">
              {loading ? <><Spinner size="sm" />Submitting...</> : <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>Submit</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Work type badge colors ────────────────────────────────────────────────────
const WORK_COLORS = {
  Remote:   'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  'On-site':'bg-amber-500/10  border-amber-500/20  text-amber-400',
  Hybrid:   'bg-violet-500/10 border-violet-500/20 text-violet-400',
};

// ── Job Card — supports list and grid view ────────────────────────────────────
function JobCard({ job, onApply, appliedIds, view }) {
  const [expanded, setExpanded] = useState(false);
  const alreadyApplied = appliedIds.has(job._id);
  const posted = new Date(job.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const workType = getWorkType(job);

  const GRADS = [
    'from-sky-500 to-blue-600', 'from-violet-500 to-purple-600',
    'from-emerald-500 to-teal-600', 'from-rose-500 to-pink-600',
    'from-amber-500 to-orange-600', 'from-indigo-500 to-blue-700',
  ];
  const grad = GRADS[(job.company?.charCodeAt(0) || 0) % GRADS.length];

  // ── Grid card ────────────────────────────────────────────────────────────────
  if (view === 'grid') {
    return (
      <div className={`bg-[#0D1220] border rounded-2xl transition-all duration-200 flex flex-col ${expanded ? 'border-sky-500/25' : 'border-white/[0.06] hover:border-white/[0.12]'}`}>
        <div className="p-5 flex-1 flex flex-col">
          {/* Top: avatar + badges */}
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${grad} flex items-center justify-center text-white font-black text-base flex-shrink-0 shadow-lg`}>
              {(job.company || '?')[0].toUpperCase()}
            </div>
            <div className="flex flex-wrap gap-1.5 justify-end">
              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${WORK_COLORS[workType] || WORK_COLORS['On-site']}`}>{workType}</span>
              {job.salary && <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold">{job.salary}</span>}
            </div>
          </div>

          {/* Title + company */}
          <h3 className="font-bold text-white text-sm leading-snug">{job.title}</h3>
          <p className="text-sky-400/80 text-xs font-medium mt-0.5">{job.company}</p>

          {/* Location + date */}
          <div className="flex items-center gap-3 mt-2">
            <span className="flex items-center gap-1 text-[11px] text-slate-500">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
              {job.location}
            </span>
            <span className="text-[11px] text-slate-600">{posted}</span>
          </div>

          {/* Description */}
          <p className={`text-slate-500 text-xs mt-2.5 leading-relaxed flex-1 ${expanded ? '' : 'line-clamp-3'}`}>{job.description}</p>

          {/* Requirements */}
          {expanded && job.requirements && (
            <div className="mt-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Requirements</p>
              <p className="text-slate-500 text-xs leading-relaxed">{job.requirements}</p>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-5 pb-4 flex items-center gap-2 border-t border-white/[0.04] pt-3">
          {alreadyApplied ? (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>Applied
            </span>
          ) : (
            <button onClick={() => onApply(job)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold rounded-lg transition-all hover:shadow-md hover:shadow-sky-500/20 active:scale-[0.97]">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>Apply
            </button>
          )}
          <button onClick={() => setExpanded(e => !e)}
            className="flex items-center gap-1 px-3 py-1.5 border border-white/[0.08] hover:border-white/20 text-slate-400 hover:text-white text-xs font-semibold rounded-lg transition-all ml-auto">
            {expanded ? 'Less' : 'Details'}
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              style={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </button>
        </div>
      </div>
    );
  }

  // ── List card ────────────────────────────────────────────────────────────────
  return (
    <div className={`bg-[#0D1220] border rounded-2xl transition-all duration-200 ${expanded ? 'border-sky-500/25' : 'border-white/[0.06] hover:border-white/[0.12]'}`}>
      <div className="p-5">
        <div className="flex items-start gap-4">
          <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${grad} flex items-center justify-center text-white font-black text-base flex-shrink-0 shadow-lg`}>
            {(job.company || '?')[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            {/* Title + salary */}
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h3 className="font-bold text-white text-base leading-tight">{job.title}</h3>
                <p className="text-sky-400/80 text-sm font-medium mt-0.5">{job.company}</p>
              </div>
              {job.salary && (
                <span className="flex-shrink-0 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold whitespace-nowrap">{job.salary}</span>
              )}
            </div>

            {/* Meta */}
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              <span className="flex items-center gap-1.5 text-xs text-slate-500">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                {job.location}
              </span>
              <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${WORK_COLORS[workType] || WORK_COLORS['On-site']}`}>
                {workType}
              </span>
              <span className="flex items-center gap-1 text-xs text-slate-600">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                {posted}
              </span>
              {job.postedBy?.name && <span className="text-xs text-slate-600">by {job.postedBy.name}</span>}
            </div>

            {/* Description */}
            <p className={`text-slate-500 text-xs mt-2.5 leading-relaxed ${expanded ? '' : 'line-clamp-2'}`}>{job.description}</p>

            {/* Requirements — only shown when expanded AND field exists */}
            {expanded && job.requirements && (
              <div className="mt-4 p-4 rounded-xl bg-white/[0.02] border border-white/[0.05] space-y-1.5">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Requirements</p>
                <p className="text-slate-500 text-xs leading-relaxed">{job.requirements}</p>
              </div>
            )}
            {expanded && !job.requirements && (
              <p className="mt-3 text-xs text-slate-600 italic">No requirements listed.</p>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2.5 mt-4">
              {alreadyApplied ? (
                <span className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>Applied
                </span>
              ) : (
                <button onClick={() => onApply(job)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold rounded-lg transition-all hover:shadow-md hover:shadow-sky-500/20 active:scale-[0.97]">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>Apply Now
                </button>
              )}
              <button onClick={() => setExpanded(e => !e)}
                className="flex items-center gap-1.5 px-4 py-2 border border-white/[0.08] hover:border-white/20 text-slate-400 hover:text-white text-xs font-semibold rounded-lg transition-all">
                {expanded ? 'Show less' : 'See details'}
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  style={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function JobsPage() {
  const { user, logout, getToken } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [applyingJob, setApplyingJob] = useState(null);
  const [appliedIds, setAppliedIds] = useState(new Set());
  const [successMsg, setSuccessMsg] = useState('');
  const [mounted, setMounted] = useState(false);
  const [view, setView] = useState('list'); // 'list' | 'grid'

  // ── Notifications ────────────────────────────────────────────────────────
  const { notifications, dismissNotif, openNotif } = useNotifications(user?.id);
  const handleOpenNotif = (notif) => {
    if (user?.role === 'job_seeker') navigate('/jobseeker/dashboard/chats');
    else if (user?.role === 'employer') navigate('/employer/dashboard/chats');
  };

  useEffect(() => {
    setTimeout(() => setMounted(true), 60);

    async function loadJobs() {
      setLoading(true);
      try {
        const res = await fetch(`${API}/jobs`);
        const data = await res.json();
        setJobs(Array.isArray(data) ? data : (data.jobs || []));
      } catch {
        setJobs([]);
      } finally {
        setLoading(false);
      }
    }

    async function loadMyApplications() {
      try {
        const res = await fetch(`${API}/applications/my`, {
          headers: { Authorization: `Bearer ${getToken()}` },
        });
        const data = await res.json();
        const apps = Array.isArray(data) ? data : (data.applications || []);
        setAppliedIds(new Set(apps.map(a => a.job?._id || a.job)));
      } catch {
        /* silently ignore */
      }
    }

    loadJobs();
    loadMyApplications();
  }, [getToken]);

  function handleApplySuccess(jobId) {
    setAppliedIds(prev => new Set([...prev, jobId]));
    setSuccessMsg('Application submitted! 🎉');
    setTimeout(() => setSuccessMsg(''), 4000);
  }

  const filtered = jobs.filter(j => {
    const q = search.toLowerCase();
    const matchSearch = !q
      || j.title?.toLowerCase().includes(q)
      || j.company?.toLowerCase().includes(q)
      || j.location?.toLowerCase().includes(q);
    // ← Fixed: normalize workType before comparing
    const wt = getWorkType(j);
    const matchFilter = filter === 'All' || wt === filter;
    return matchSearch && matchFilter;
  });

  // Count per work type for filter tabs
  function countType(t) {
    return jobs.filter(j => getWorkType(j) === t).length;
  }

  return (
    <div className="min-h-screen bg-[#080C14] text-white" style={{ opacity: mounted ? 1 : 0, transition: 'opacity 0.35s ease' }}>
      <NotificationProvider notifications={notifications} onDismiss={dismissNotif} onOpen={handleOpenNotif} />

      {/* NAV */}
      <nav className="sticky top-0 z-40 flex items-center justify-between px-5 sm:px-8 py-4 border-b border-white/[0.06] bg-[#080C14] backdrop-blur-md">
        <button onClick={() => navigate('/')} className="font-black text-xl tracking-tight text-white hover:opacity-75 transition-opacity">
          Work<span className="text-sky-400">Hub</span>
        </button>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/[0.08]">
            <div className="w-5 h-5 rounded-full bg-sky-500 flex items-center justify-center text-[10px] font-black text-white">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <span className="text-xs text-slate-300 font-medium">{user?.name}</span>
          </div>
          <button onClick={logout} className="px-3.5 py-1.5 text-xs font-semibold text-slate-400 hover:text-white border border-white/[0.08] hover:border-white/20 rounded-full transition-all">
            Log out
          </button>
        </div>
      </nav>

      {/* Success toast */}
      {successMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-emerald-500/[0.15] border border-emerald-500/30 text-emerald-400 text-sm font-semibold shadow-2xl backdrop-blur-sm whitespace-nowrap"
          style={{ animation: 'fadeUp 0.3s ease' }}>
          <style>{`@keyframes fadeUp{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translate(-50%,0)}}`}</style>
          {successMsg}
        </div>
      )}

      {/* HEADER */}
      <div className="max-w-5xl mx-auto px-5 sm:px-8 pt-10 pb-6">
        <div className="mb-3">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
            {jobs.length} open positions
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
          Find your next{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-indigo-400">opportunity</span>
        </h1>
        <p className="text-slate-400 text-sm mt-2">Browse all open positions posted by verified employers.</p>

        {/* Search + layout toggle */}
        <div className="mt-5 flex gap-2">
          <div className="relative flex-1">
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search title, company, location..."
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-[#0D1220] border border-white/[0.08] hover:border-white/[0.15] focus:border-sky-500 focus:shadow-[0_0_0_3px_rgba(14,165,233,0.1)] text-white text-sm outline-none transition-all placeholder:text-slate-600" />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            )}
          </div>
          {/* Layout toggle */}
          <div className="flex rounded-xl border border-white/[0.08] overflow-hidden flex-shrink-0">
            <button onClick={() => setView('list')} title="List view"
              className={`w-10 h-full flex items-center justify-center transition-all ${view === 'list' ? 'bg-sky-500 text-white' : 'bg-[#0D1220] text-slate-500 hover:text-slate-300'}`}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
            <button onClick={() => setView('grid')} title="Grid view"
              className={`w-10 h-full flex items-center justify-center transition-all ${view === 'grid' ? 'bg-sky-500 text-white' : 'bg-[#0D1220] text-slate-500 hover:text-slate-300'}`}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
            </button>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
          {JOB_TYPES.map(t => (
            <button key={t} onClick={() => setFilter(t)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap flex-shrink-0 ${
                filter === t ? 'bg-sky-500 border-sky-500 text-white shadow-lg shadow-sky-500/20' : 'border-white/[0.08] text-slate-500 hover:border-white/20 hover:text-slate-300 bg-[#0D1220]'
              }`}>
              {t}
              {t !== 'All' && <span className="ml-1.5 text-[10px] opacity-60">{countType(t)}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* JOB LIST */}
      <div className="max-w-5xl mx-auto px-5 sm:px-8 pb-16">
        {/* Results bar */}
        {!loading && (
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs text-slate-600">
              {filtered.length === jobs.length ? `${jobs.length} jobs` : `${filtered.length} of ${jobs.length} jobs`}
              {search && <span> matching "<span className="text-slate-400">{search}</span>"</span>}
            </p>
            {(search || filter !== 'All') && (
              <button onClick={() => { setSearch(''); setFilter('All'); }} className="text-xs text-sky-400 hover:text-sky-300 transition-colors">Clear filters</button>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-28 gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#0D1220] border border-white/[0.05] flex items-center justify-center"><Spinner /></div>
            <p className="text-slate-600 text-sm">Fetching jobs...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-28 gap-5 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#0D1220] border border-white/[0.05] flex items-center justify-center text-3xl">{search ? '🔍' : '📭'}</div>
            <div>
              <p className="text-white font-bold">{search ? `No results for "${search}"` : 'No jobs posted yet'}</p>
              <p className="text-slate-500 text-sm mt-1">{search ? 'Try different keywords or clear the filter.' : 'Employers are joining — check back soon.'}</p>
            </div>
            {(search || filter !== 'All') && (
              <button onClick={() => { setSearch(''); setFilter('All'); }} className="px-5 py-2 border border-white/[0.08] hover:border-white/20 text-slate-400 hover:text-white text-sm font-semibold rounded-xl transition-all">Clear filters</button>
            )}
          </div>
        ) : view === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(job => <JobCard key={job._id} job={job} onApply={setApplyingJob} appliedIds={appliedIds} view="grid" />)}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(job => <JobCard key={job._id} job={job} onApply={setApplyingJob} appliedIds={appliedIds} view="list" />)}
          </div>
        )}
      </div>

      {applyingJob && (
        <ApplyModal job={applyingJob} onClose={() => setApplyingJob(null)} onSuccess={handleApplySuccess} />
      )}
    </div>
  );
}