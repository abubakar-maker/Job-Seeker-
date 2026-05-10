import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { NotificationProvider, useNotifications } from '../components/NotificationToast';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

const statusLabels = {
  pending: 'Pending',
  reviewed: 'Reviewed',
  shortlisted: 'Shortlisted',
  rejected: 'Rejected',
};

const STATUS_STYLES = {
  pending:     'bg-amber-500/10 border-amber-500/20 text-amber-300',
  reviewed:    'bg-sky-500/10 border-sky-500/20 text-sky-300',
  shortlisted: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300',
  rejected:    'bg-red-500/10 border-red-500/20 text-red-300',
};

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, getToken, updateUser } = useAuth();
  const [profile, setProfile] = useState({ name: '', email: '', role: '', bio: '', avatarUrl: '' });
  const [applications, setApplications] = useState([]);
  const [loadingApps, setLoadingApps] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // ── Notifications ────────────────────────────────────────────────────────
  const { notifications, dismissNotif, openNotif } = useNotifications(user?.id);
  const handleOpenNotif = () => {
    if (user?.role === 'job_seeker') navigate('/jobseeker/dashboard/chats');
    else if (user?.role === 'employer') navigate('/employer/dashboard/chats');
  };

  function handleAvatarFile(event) {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      setProfile((prev) => ({ ...prev, avatarUrl: reader.result || prev.avatarUrl }));
    };
    reader.readAsDataURL(file);
  }

  useEffect(() => {
    if (!user) return;
    setProfile({ name: user.name || '', email: user.email || '', role: user.role || '', bio: user.bio || '', avatarUrl: user.avatarUrl || '' });
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const path = user.role === 'job_seeker' ? '/applications/my' : '/applications/employer';
    setLoadingApps(true);
    fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${getToken()}` } })
      .then((res) => res.json())
      .then((data) => { setApplications(data.success ? (data.applications || []) : []); })
      .catch(() => { setApplications([]); })
      .finally(() => setLoadingApps(false));
  }, [user, getToken]);

  async function handleSave(e) {
    e.preventDefault();
    setError(''); setMessage(''); setSaving(true);
    try {
      const res = await fetch(`${API}/auth/profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ name: profile.name, bio: profile.bio, avatarUrl: profile.avatarUrl }),
      });
      const data = await res.json();
      if (!data.success) { setError(data.message || 'Unable to update profile.'); return; }
      updateUser(data.user);
      setMessage('Profile updated successfully.');
    } catch {
      setError('Unable to save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  const initials = profile.name?.[0]?.toUpperCase() || 'U';

  return (
    <div className="min-h-screen bg-[#080C14] text-white">
      <NotificationProvider notifications={notifications} onDismiss={dismissNotif} onOpen={handleOpenNotif} />

      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-sky-500/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-indigo-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">

        {/* ── Header ── */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between mb-10 sm:mb-14">
          <div>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="mb-5 inline-flex items-center gap-2 text-slate-500 text-sm hover:text-slate-200 transition-colors group"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="group-hover:-translate-x-0.5 transition-transform">
                <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
              </svg>
              Back
            </button>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-none">Profile <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-indigo-400">Settings</span></h1>
            <p className="text-slate-500 mt-3 text-sm leading-relaxed max-w-md">
              Manage your public profile and track your application history.
            </p>
          </div>

          {/* Identity card */}
          <div className="flex-shrink-0 flex items-center gap-3 px-4 py-3 rounded-2xl border border-white/8 bg-white/3 backdrop-blur-sm">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-500 flex items-center justify-center text-sm font-black text-white flex-shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate max-w-[160px]">{profile.email}</p>
              <span className="inline-flex items-center gap-1.5 mt-0.5 px-2 py-0.5 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-[10px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                {profile.role?.replace('_', ' ')}
              </span>
            </div>
          </div>
        </div>

        {/* ── Two-column grid ── */}
        <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">

          {/* LEFT COLUMN */}
          <div className="space-y-5">

            {/* ── Profile Preview card ── */}
            <div className="rounded-2xl border border-white/8 bg-[#0D1220] overflow-hidden">
              <div className="px-5 sm:px-6 pt-5 sm:pt-6 pb-4 border-b border-white/5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Public Profile</p>
                  <h2 className="text-base font-black text-white">How others see you</h2>
                </div>
                <span className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/8 bg-white/3 text-xs font-semibold text-slate-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {user?.role === 'job_seeker' ? 'Job Seeker' : 'Employer'}
                </span>
              </div>

              <div className="p-5 sm:p-6">
                <div className="flex gap-5 items-start">
                  {/* Avatar */}
                  <div className="flex-shrink-0">
                    <div className="relative">
                      {profile.avatarUrl ? (
                        <img
                          src={profile.avatarUrl}
                          alt="Avatar"
                          className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover ring-2 ring-sky-500/20 shadow-lg shadow-sky-500/10"
                        />
                      ) : (
                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-sky-500/20 to-indigo-500/20 border border-sky-500/20 flex items-center justify-center text-3xl font-black text-sky-400">
                          {initials}
                        </div>
                      )}
                      <label className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-sky-500 hover:bg-sky-400 border-2 border-[#0D1220] flex items-center justify-center cursor-pointer transition-colors shadow-lg shadow-sky-500/30">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                          <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
                          <circle cx="12" cy="13" r="4"/>
                        </svg>
                        <input type="file" accept="image/*" onChange={handleAvatarFile} className="sr-only" />
                      </label>
                    </div>
                  </div>

                  {/* Name + Bio */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xl font-black text-white leading-tight truncate">
                      {profile.name || <span className="text-slate-600">Your Name</span>}
                    </h3>
                    <p className="text-sky-400/80 text-xs font-semibold mt-0.5 truncate">{profile.email}</p>
                    <p className="mt-3 text-slate-400 text-sm leading-relaxed line-clamp-3">
                      {profile.bio || <span className="text-slate-600 italic">No bio yet — add one below to stand out.</span>}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Applications card ── */}
            <div className="rounded-2xl border border-white/8 bg-[#0D1220] overflow-hidden">
              <div className="px-5 sm:px-6 pt-5 sm:pt-6 pb-4 border-b border-white/5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">
                    {user?.role === 'job_seeker' ? 'My Applications' : 'Received Applications'}
                  </p>
                  <h2 className="text-base font-black text-white">Application History</h2>
                </div>
                {applications.length > 0 && (
                  <span className="flex-shrink-0 w-7 h-7 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs font-black flex items-center justify-center">
                    {applications.length}
                  </span>
                )}
              </div>

              <div className="p-4 sm:p-5 space-y-3">
                {loadingApps ? (
                  <>
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="rounded-xl bg-white/3 border border-white/5 p-4 animate-pulse">
                        <div className="flex justify-between gap-3">
                          <div className="space-y-2 flex-1">
                            <div className="h-3 bg-white/5 rounded-lg w-1/3" />
                            <div className="h-4 bg-white/5 rounded-lg w-2/3" />
                            <div className="h-3 bg-white/5 rounded-lg w-1/2" />
                          </div>
                          <div className="w-20 h-6 bg-white/5 rounded-full" />
                        </div>
                      </div>
                    ))}
                  </>
                ) : applications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-white/3 border border-white/5 flex items-center justify-center text-2xl">
                      {user?.role === 'job_seeker' ? '📋' : '📭'}
                    </div>
                    <div>
                      <p className="text-white font-bold text-sm">No applications yet</p>
                      <p className="text-slate-500 text-xs mt-1 max-w-[220px] leading-relaxed">
                        {user?.role === 'job_seeker'
                          ? 'Start applying to jobs to track them here.'
                          : 'Post a job to start receiving applications.'}
                      </p>
                    </div>
                    <button
                      onClick={() => navigate(user?.role === 'job_seeker' ? '/jobs' : '/employer/dashboard')}
                      className="px-4 py-2 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/20 text-sky-400 text-xs font-semibold transition-all"
                    >
                      {user?.role === 'job_seeker' ? 'Browse Jobs →' : 'Go to Dashboard →'}
                    </button>
                  </div>
                ) : (
                  applications.map((app) => {
                    const statusStyle = STATUS_STYLES[app.status] || STATUS_STYLES.pending;
                    return (
                      <div
                        key={app._id}
                        className="group rounded-xl border border-white/5 hover:border-white/10 bg-[#080C14] hover:bg-[#0a0f1a] p-4 transition-all duration-200"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] text-slate-600 uppercase tracking-widest font-bold mb-1 truncate">
                              {user.role === 'job_seeker'
                                ? (app.job?.company || 'Company unavailable')
                                : (app.job?.title || 'Position unavailable')}
                            </p>
                            <h3 className="text-sm font-bold text-white truncate">
                              {user.role === 'job_seeker'
                                ? (app.job?.title || 'Title unavailable')
                                : (app.applicant?.name || 'Applicant')}
                            </h3>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
                              <span className="flex items-center gap-1 text-[11px] text-slate-600">
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                                {new Date(app.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                              </span>
                              <span className="text-[11px] text-slate-600 truncate max-w-[140px]">
                                {user.role === 'job_seeker' ? (app.job?.company || '') : (app.applicant?.email || '')}
                              </span>
                            </div>
                          </div>
                          <span className={`flex-shrink-0 px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider ${statusStyle}`}>
                            {statusLabels[app.status] || app.status}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN — Edit form */}
          <div className="rounded-2xl border border-white/8 bg-[#0D1220] overflow-hidden h-fit sticky top-6">
            <div className="px-5 sm:px-6 pt-5 sm:pt-6 pb-4 border-b border-white/5">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Edit Profile</p>
              <h2 className="text-base font-black text-white">Update your info</h2>
              <p className="text-slate-500 text-xs mt-1.5 leading-relaxed">Changes are reflected immediately after saving.</p>
            </div>

            <form className="p-5 sm:p-6 space-y-5" onSubmit={handleSave}>

              {/* Full name */}
              <div>
                <label className="block text-[11px] text-slate-400 uppercase tracking-widest font-bold mb-1.5">
                  Full Name <span className="text-sky-400">*</span>
                </label>
                <input
                  value={profile.name}
                  onChange={(e) => setProfile((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Your full name"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-[#080C14] border border-white/8 hover:border-white/15 focus:border-sky-500 focus:shadow-[0_0_0_3px_rgba(14,165,233,0.1)] text-white text-sm outline-none transition-all placeholder:text-slate-700"
                />
              </div>

              {/* Photo URL */}
              <div>
                <label className="block text-[11px] text-slate-400 uppercase tracking-widest font-bold mb-1.5">
                  Photo URL
                </label>
                <input
                  value={profile.avatarUrl}
                  onChange={(e) => setProfile((prev) => ({ ...prev, avatarUrl: e.target.value }))}
                  placeholder="https://example.com/photo.jpg"
                  className="w-full px-4 py-3 rounded-xl bg-[#080C14] border border-white/8 hover:border-white/15 focus:border-sky-500 focus:shadow-[0_0_0_3px_rgba(14,165,233,0.1)] text-white text-sm outline-none transition-all placeholder:text-slate-700"
                />
                <p className="text-[11px] text-slate-600 mt-1.5 ml-1">Or use the camera button on your avatar above.</p>
              </div>

              {/* Email — read only */}
              <div>
                <label className="block text-[11px] text-slate-400 uppercase tracking-widest font-bold mb-1.5">
                  Email Address
                </label>
                <div className="w-full px-4 py-3 rounded-xl bg-white/3 border border-white/5 text-slate-500 text-sm flex items-center gap-2">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-shrink-0"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                  <span className="truncate">{profile.email}</span>
                  <span className="ml-auto text-[10px] bg-white/5 px-2 py-0.5 rounded-full text-slate-600 flex-shrink-0">Read-only</span>
                </div>
              </div>

              {/* Bio */}
              <div>
                <label className="block text-[11px] text-slate-400 uppercase tracking-widest font-bold mb-1.5">
                  About You
                </label>
                <textarea
                  value={profile.bio}
                  onChange={(e) => setProfile((prev) => ({ ...prev, bio: e.target.value }))}
                  rows={5}
                  placeholder="Share your background, skills, and what you're looking for..."
                  className="w-full px-4 py-3 rounded-xl bg-[#080C14] border border-white/8 hover:border-white/15 focus:border-sky-500 focus:shadow-[0_0_0_3px_rgba(14,165,233,0.1)] text-white text-sm outline-none transition-all resize-none placeholder:text-slate-700 leading-relaxed"
                />
                <p className="text-[11px] text-slate-600 mt-1.5 ml-1">{profile.bio.length}/500 characters</p>
              </div>

              {/* Feedback */}
              {(message || error) && (
                <div className={`flex items-start gap-2.5 px-4 py-3 rounded-xl border text-sm ${
                  message
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    : 'bg-red-500/10 border-red-500/20 text-red-400'
                }`}>
                  <svg className="w-4 h-4 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    {message
                      ? <><circle cx="12" cy="12" r="10"/><polyline points="9 12 11 14 15 10"/></>
                      : <><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></>
                    }
                  </svg>
                  {message || error}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-sky-500/20 active:scale-[0.98] flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                    Saving...
                  </>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                    Save Changes
                  </>
                )}
              </button>
            </form>
          </div>

        </div>
      </div>
    </div>
  );
}