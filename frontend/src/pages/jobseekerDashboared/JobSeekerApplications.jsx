import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export default function JobSeekerApplications() {
  const navigate = useNavigate();
  const { getToken } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadApplications() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API}/applications/my`, {
          headers: { Authorization: `Bearer ${getToken()}` },
        });
        const data = await res.json();
        setApplications(Array.isArray(data) ? data : (data.applications || []));
      } catch (err) {
        setError('Unable to load your applications.');
      } finally {
        setLoading(false);
      }
    }
    loadApplications();
  }, [getToken]);

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-5 lg:px-8 py-5 sm:py-7">
      <header className="mb-6">
        <h1 className="text-xl font-black text-white">My Applications</h1>
        <p className="text-sm text-slate-500 mt-2">Track submitted applications and see status updates from employers.</p>
        <button
          onClick={() => navigate('/jobseeker/dashboard/chats')}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-sky-500 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-400 transition-all"
        >
          Open messages
        </button>
      </header>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400">Loading applications…</div>
      ) : error ? (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-5 text-sm text-red-200">{error}</div>
      ) : applications.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0D1220] px-4 py-8 text-center text-slate-400">
          You haven't applied to any jobs yet. Browse jobs to submit your first application.
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map(app => (
            <div key={app._id} className="rounded-3xl border border-white/10 bg-[#0D1220] p-5 shadow-sm shadow-black/10">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-white">{app.job?.title || 'Unknown role'}</h2>
                  <p className="text-sm text-slate-500 mt-1">{app.job?.company || 'Unknown company'}</p>
                </div>
                <span className="inline-flex items-center rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300">
                  {app.status || 'pending'}
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-[#080C14] p-4">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">Applied</p>
                  <p className="mt-2 text-sm text-slate-300">{new Date(app.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#080C14] p-4">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">Cover letter</p>
                  <p className="mt-2 text-sm text-slate-300 line-clamp-3">{app.coverLetter || 'No cover letter provided.'}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#080C14] p-4">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">Resume link</p>
                  <p className="mt-2 text-sm text-slate-300 truncate">{app.resumeLink || 'Not provided'}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
