import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Spinner, StatCard,
  JOB_TITLES, WORK_TYPES, SALARY_PERIODS,
} from './components/Shared';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

// ─── TitleDropdown ────────────────────────────────────────────────────────────
function TitleDropdown({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(value);
  const filtered = JOB_TITLES.filter(t => t.toLowerCase().includes(search.toLowerCase()));

  useEffect(() => { setSearch(value); }, [value]);

  return (
    <div className="relative">
      <label className="block text-[11px] text-slate-400 uppercase tracking-widest font-bold mb-1.5">
        Job Title<span className="text-sky-400 ml-0.5">*</span>
      </label>
      <div className="relative">
        <input
          type="text"
          value={search}
          onChange={e => { setSearch(e.target.value); onChange(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="e.g. Frontend Developer"
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#080C14] border border-white/8 hover:border-white/15 focus:border-sky-500 focus:shadow-[0_0_0_3px_rgba(14,165,233,0.1)] text-white text-sm outline-none transition-all placeholder:text-slate-700 pr-9"
        />
        <svg className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </div>
      {open && filtered.length > 0 && (
        <div className="absolute z-50 top-full mt-1.5 w-full bg-[#0D1220] border border-white/10 rounded-xl shadow-2xl max-h-48 overflow-y-auto">
          {filtered.map(t => (
            <button
              key={t}
              type="button"
              onMouseDown={() => { onChange(t); setSearch(t); setOpen(false); }}
              className={`w-full text-left px-3.5 py-2.5 text-sm transition-colors hover:bg-white/5 ${value === t ? 'text-sky-400 font-semibold' : 'text-slate-300'}`}
            >
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── WorkTypePicker ───────────────────────────────────────────────────────────
function WorkTypePicker({ value, onChange }) {
  return (
    <div>
      <label className="block text-[11px] text-slate-400 uppercase tracking-widest font-bold mb-1.5">
        Work Type<span className="text-sky-400 ml-0.5">*</span>
      </label>
      <div className="grid grid-cols-3 gap-2">
        {WORK_TYPES.map(w => (
          <button
            key={w.value}
            type="button"
            onClick={() => onChange(w.value)}
            className={`relative flex flex-col items-center gap-1 py-3 px-1 rounded-xl border text-center transition-all duration-150 ${
              value === w.value
                ? 'border-sky-500 bg-sky-500/10 text-white'
                : 'border-white/8 bg-[#080C14] text-slate-500 hover:border-white/20 hover:text-slate-300'
            }`}
          >
            {value === w.value && (
              <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full bg-sky-500 flex items-center justify-center">
                <svg width="7" height="5" viewBox="0 0 8 6" fill="none">
                  <path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
            )}
            <span className="text-lg">{w.icon}</span>
            <span className="text-[11px] font-bold">{w.label}</span>
            <span className="text-[10px] text-slate-600 leading-tight hidden sm:block">{w.desc}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── SalaryInput ──────────────────────────────────────────────────────────────
function SalaryInput({ minVal, maxVal, period, onMinChange, onMaxChange, onPeriodChange }) {
  function onlyNums(val) { return val.replace(/[^0-9]/g, '').slice(0, 7); }
  return (
    <div>
      <label className="block text-[11px] text-slate-400 uppercase tracking-widest font-bold mb-1.5">Salary Range</label>
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm font-bold">$</span>
          <input
            type="text" inputMode="numeric" value={minVal}
            onChange={e => onMinChange(onlyNums(e.target.value))}
            placeholder="450" maxLength={7}
            className="w-full pl-7 pr-2 py-2.5 rounded-xl bg-[#080C14] border border-white/8 hover:border-white/15 focus:border-sky-500 focus:shadow-[0_0_0_3px_rgba(14,165,233,0.1)] text-white text-sm outline-none transition-all placeholder:text-slate-700"
          />
        </div>
        <span className="text-slate-600 text-sm font-bold flex-shrink-0">–</span>
        <div className="relative flex-1 min-w-0">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm font-bold">$</span>
          <input
            type="text" inputMode="numeric" value={maxVal}
            onChange={e => onMaxChange(onlyNums(e.target.value))}
            placeholder="950" maxLength={7}
            className="w-full pl-7 pr-2 py-2.5 rounded-xl bg-[#080C14] border border-white/8 hover:border-white/15 focus:border-sky-500 focus:shadow-[0_0_0_3px_rgba(14,165,233,0.1)] text-white text-sm outline-none transition-all placeholder:text-slate-700"
          />
        </div>
        <div className="flex rounded-xl border border-white/8 overflow-hidden flex-shrink-0">
          {SALARY_PERIODS.map(p => (
            <button
              key={p} type="button" onClick={() => onPeriodChange(p)}
              className={`px-2.5 py-2.5 text-xs font-bold transition-all ${period === p ? 'bg-sky-500 text-white' : 'bg-[#080C14] text-slate-500 hover:text-slate-300'}`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
      {(minVal || maxVal) && (
        <p className="text-xs text-slate-500 mt-1.5 ml-1">
          Preview: <span className="text-emerald-400 font-semibold">${minVal || '0'} – ${maxVal || '0'}{period}</span>
        </p>
      )}
    </div>
  );
}

// ─── MField ───────────────────────────────────────────────────────────────────
function MField({ label, value, onChange, placeholder, required }) {
  return (
    <div>
      <label className="block text-[11px] text-slate-400 uppercase tracking-widest font-bold mb-1.5">
        {label}{required && <span className="text-sky-400 ml-0.5">*</span>}
      </label>
      <input
        type="text" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full px-3.5 py-2.5 rounded-xl bg-[#080C14] border border-white/8 hover:border-white/15 focus:border-sky-500 focus:shadow-[0_0_0_3px_rgba(14,165,233,0.1)] text-white text-sm outline-none transition-all duration-200 placeholder:text-slate-700"
      />
    </div>
  );
}

// ─── JobCard ──────────────────────────────────────────────────────────────────
function JobCard({ job, onDelete }) {
  const [deleting, setDeleting] = useState(false);
  const { getToken } = useAuth();
  const posted = new Date(job.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const workType = job.workType || (job.location?.toLowerCase().includes('remote') ? 'Remote' : 'On-site');

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`${API}/jobs/${job._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok || res.status === 204) onDelete(job._id);
      else setDeleting(false);
    } catch { setDeleting(false); }
  }

  return (
    <div className="group bg-[#0D1220] border border-white/5 hover:border-sky-500/20 rounded-2xl p-4 sm:p-5 transition-all duration-200 hover:bg-[#0f1628]">
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-2 flex-wrap mb-1">
            <h3 className="font-bold text-white text-sm leading-tight break-words">{job.title}</h3>
            <div className="flex gap-1.5 flex-wrap">
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-semibold whitespace-nowrap">Active</span>
              <span className="px-2 py-0.5 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-[10px] font-semibold whitespace-nowrap">{workType}</span>
            </div>
          </div>
          <p className="text-sky-400/80 text-xs font-medium truncate">{job.company}</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
            <span className="flex items-center gap-1 text-[11px] text-slate-500">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-shrink-0"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
              <span className="truncate max-w-[120px]">{job.location}</span>
            </span>
            {job.salary && (
              <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-semibold">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-shrink-0"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>
                <span className="truncate max-w-[100px]">{job.salary}</span>
              </span>
            )}
            <span className="flex items-center gap-1 text-[11px] text-slate-500">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-shrink-0"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              {posted}
            </span>
          </div>
          {job.description && (
            <p className="text-slate-500 text-[11px] mt-2 line-clamp-2 leading-relaxed break-words">{job.description}</p>
          )}
        </div>
        <button
          onClick={handleDelete} disabled={deleting} title="Delete job"
          className="flex-shrink-0 w-8 h-8 rounded-lg border border-white/5 hover:border-red-500/40 hover:bg-red-500/10 flex items-center justify-center text-slate-600 hover:text-red-400 transition-all duration-200 disabled:opacity-40"
        >
          {deleting
            ? <Spinner size="sm" />
            : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
          }
        </button>
      </div>
    </div>
  );
}

// ─── PostJobModal ─────────────────────────────────────────────────────────────
function PostJobModal({ onClose, onPosted }) {
  const { getToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ title: '', company: '', location: '', workType: 'Remote', description: '', requirements: '' });
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [salaryPeriod, setSalaryPeriod] = useState('/mon');

  function set(k, v) { setForm(prev => ({ ...prev, [k]: v })); }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title || !form.company || !form.location || !form.description || !form.workType) {
      setError('Title, company, location, work type and description are required.');
      return;
    }
    setLoading(true); setError('');
    const tok = getToken();
    if (!tok) { setError('Not logged in. Please refresh.'); setLoading(false); return; }
    const salary = salaryMin || salaryMax ? `$${salaryMin || '0'} – $${salaryMax || '0'}${salaryPeriod}` : '';
    try {
      const res = await fetch(`${API}/jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ ...form, salary }),
      });
      let data; try { data = await res.json(); } catch { data = {}; }
      if (res.ok && data.success !== false) { onPosted(data.job || data); onClose(); }
      else { setError(data.message || `Error ${res.status}`); }
    } catch { setError('Cannot reach server.'); }
    finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full sm:max-w-2xl bg-[#0D1220] border border-white/10 sm:rounded-2xl rounded-t-2xl shadow-2xl flex flex-col max-h-[95vh] sm:max-h-[90vh]">

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-7 pt-5 sm:pt-6 pb-4 sm:pb-5 border-b border-white/5 flex-shrink-0">
          <div>
            <h2 className="text-base sm:text-lg font-black text-white">Post a New Job</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Fill in the details to publish your listing</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl border border-white/8 hover:border-white/20 flex items-center justify-center text-slate-500 hover:text-white transition-all">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-4 sm:py-5 space-y-4 sm:space-y-5">
            {error && (
              <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                <svg className="w-4 h-4 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                <span className="break-words">{error}</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TitleDropdown value={form.title} onChange={v => set('title', v)} />
              <MField label="Company" value={form.company} onChange={v => set('company', v)} placeholder="Your company name" required />
            </div>
            <MField label="City / Location" value={form.location} onChange={v => set('location', v)} placeholder="e.g. New York, London" required />
            <WorkTypePicker value={form.workType} onChange={v => set('workType', v)} />
            <SalaryInput
              minVal={salaryMin} maxVal={salaryMax} period={salaryPeriod}
              onMinChange={setSalaryMin} onMaxChange={setSalaryMax} onPeriodChange={setSalaryPeriod}
            />
            <div>
              <label className="block text-[11px] text-slate-400 uppercase tracking-widest font-bold mb-1.5">
                Description<span className="text-sky-400 ml-0.5">*</span>
              </label>
              <textarea
                rows={4} value={form.description} onChange={e => set('description', e.target.value)}
                placeholder="Describe the role, responsibilities, team culture..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080C14] border border-white/8 hover:border-white/15 focus:border-sky-500 focus:shadow-[0_0_0_3px_rgba(14,165,233,0.1)] text-white text-sm outline-none transition-all resize-none placeholder:text-slate-700 leading-relaxed"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 uppercase tracking-widest font-bold mb-1.5">Requirements</label>
              <textarea
                rows={3} value={form.requirements} onChange={e => set('requirements', e.target.value)}
                placeholder="Skills, years of experience, qualifications..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080C14] border border-white/8 hover:border-white/15 focus:border-sky-500 focus:shadow-[0_0_0_3px_rgba(14,165,233,0.1)] text-white text-sm outline-none transition-all resize-none placeholder:text-slate-700 leading-relaxed"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex gap-3 px-5 sm:px-7 py-4 sm:py-5 border-t border-white/5 flex-shrink-0">
            <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl border border-white/8 hover:border-white/20 text-slate-400 hover:text-white text-sm font-semibold transition-all">
              Cancel
            </button>
            <button
              type="submit" disabled={loading}
              className="flex-1 py-3 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-sky-500/20 active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {loading ? (
                <><Spinner size="sm" /> Posting...</>
              ) : (
                <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>Publish Job</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── EmployerListings (main export) ──────────────────────────────────────────
export default function EmployerListings({ appCount, onViewApplications }) {
  const { getToken } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const fetchJobs = useCallback(async () => {
    setLoadingJobs(true);
    try {
      const res = await fetch(`${API}/jobs/my`, { headers: { Authorization: `Bearer ${getToken()}` } });
      const data = await res.json();
      setJobs(Array.isArray(data) ? data : (data.jobs || []));
    } catch { setJobs([]); }
    finally { setLoadingJobs(false); }
  }, [getToken]);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  const stats = [
    { label: 'Active Listings', value: jobs.length, icon: '📋', color: 'bg-sky-500/15 text-sky-300' },
    { label: 'Total Views',     value: '—',         icon: '👁️', color: 'bg-violet-500/15 text-violet-300' },
    { label: 'Applications',    value: appCount,    icon: '📨', color: 'bg-emerald-500/15 text-emerald-300', onClick: onViewApplications },
    { label: 'Hired',           value: '—',         icon: '🎉', color: 'bg-amber-500/15 text-amber-300' },
  ];

  return (
    <>
      {/* Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between px-4 sm:px-5 lg:px-8 py-4 border-b border-white/5 bg-[#080C14]/90 backdrop-blur-md">
        <div className="min-w-0">
          <h1 className="text-sm font-black text-white tracking-tight">My Job Listings</h1>
          <p className="text-[11px] text-slate-600">{jobs.length} {jobs.length === 1 ? 'listing' : 'listings'} posted</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={fetchJobs}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-xs text-slate-500 hover:text-slate-300 border border-white/5 hover:border-white/15 rounded-xl transition-all"
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>
            Refresh
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-3 sm:px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-white text-xs sm:text-sm font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-sky-500/20 active:scale-[0.97]"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span className="hidden sm:inline">Post a Job</span>
            <span className="sm:hidden">Post</span>
          </button>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 lg:px-8 py-5 sm:py-7">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6 sm:mb-8">
          {stats.map((s, i) => <StatCard key={i} {...s} />)}
        </div>

        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Active Listings</h2>

        {loadingJobs ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Spinner />
            <p className="text-slate-600 text-sm">Loading your jobs...</p>
          </div>
        ) : jobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-white/3 border border-white/5 flex items-center justify-center text-2xl">📋</div>
            <div>
              <p className="text-white font-bold text-sm">No jobs posted yet</p>
              <p className="text-slate-500 text-xs mt-1 max-w-xs">Post your first listing to start finding candidates.</p>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-white text-sm font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-sky-500/20"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Post your first job
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {jobs.map(job => (
              <JobCard
                key={job._id}
                job={job}
                onDelete={id => setJobs(p => p.filter(j => j._id !== id))}
              />
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <PostJobModal
          onClose={() => setShowModal(false)}
          onPosted={job => setJobs(p => [job, ...p])}
        />
      )}
    </>
  );
}