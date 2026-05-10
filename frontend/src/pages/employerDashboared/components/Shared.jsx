// ─── Constants ────────────────────────────────────────────────────────────────
export const JOB_TITLES = [
  'Frontend Developer','Backend Developer','Full Stack Developer','Mobile Developer',
  'UI/UX Designer','Product Manager','DevOps Engineer','Data Scientist',
  'Machine Learning Engineer','QA Engineer','Software Architect','CTO',
  'Marketing Manager','Sales Manager','HR Manager','Operations Manager',
  'Content Writer','Graphic Designer','Video Editor','Customer Support',
  'Business Analyst','Project Manager','Scrum Master','Security Engineer',
];

export const WORK_TYPES = [
  { value: 'Remote',  label: 'Remote',  icon: '🌍', desc: 'Work from anywhere' },
  { value: 'On-site', label: 'On-site', icon: '🏢', desc: 'In-office required' },
  { value: 'Hybrid',  label: 'Hybrid',  icon: '🔀', desc: 'Mix of both' },
];

export const SALARY_PERIODS = ['/mon', '/yr'];

export const STATUS_OPTIONS = ['pending', 'reviewed', 'approved', 'shortlisted', 'rejected'];

export const STATUS_STYLES = {
  pending:     { bg: 'bg-amber-500/10',   border: 'border-amber-500/20',   text: 'text-amber-400',   dot: 'bg-amber-400',   label: 'Pending'     },
  reviewed:    { bg: 'bg-sky-500/10',     border: 'border-sky-500/20',     text: 'text-sky-400',     dot: 'bg-sky-400',     label: 'Reviewed'    },
  approved:    { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400', dot: 'bg-emerald-400', label: 'Approved'    },
  shortlisted: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400', dot: 'bg-emerald-400', label: 'Shortlisted' },
  rejected:    { bg: 'bg-red-500/10',     border: 'border-red-500/20',     text: 'text-red-400',     dot: 'bg-red-400',     label: 'Rejected'    },
};

// ─── Spinner ──────────────────────────────────────────────────────────────────
export function Spinner({ size = 'md' }) {
  const s = size === 'sm' ? 'w-3.5 h-3.5' : 'w-5 h-5';
  return (
    <svg className={`animate-spin ${s} flex-shrink-0`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
    </svg>
  );
}

// ─── StatCard ─────────────────────────────────────────────────────────────────
export function StatCard({ label, value, icon, color, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden bg-[#0D1220] border border-white/5 rounded-2xl p-4 flex items-start gap-3 transition-all duration-200 ${
        onClick ? 'cursor-pointer hover:border-sky-500/30 hover:bg-[#0f1628]' : 'hover:border-white/10'
      }`}
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${color}`}>{icon}</div>
      <div className="min-w-0">
        <p className="text-xl font-black text-white tracking-tight truncate">{value}</p>
        <p className="text-xs text-slate-500 mt-0.5 font-medium leading-tight">{label}</p>
      </div>
    </div>
  );
}

// ─── StatusBadge ──────────────────────────────────────────────────────────────
export function StatusBadge({ status }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold whitespace-nowrap ${s.bg} ${s.border} ${s.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${s.dot}`} />
      {s.label}
    </span>
  );
}