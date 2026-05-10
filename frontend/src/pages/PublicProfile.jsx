import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { NotificationProvider, useNotifications } from '../components/NotificationToast';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export default function PublicProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, getToken } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ── Notifications ────────────────────────────────────────────────────────
  const { notifications, dismissNotif, openNotif } = useNotifications(currentUser?.id);
  const handleOpenNotif = () => {
    if (currentUser?.role === 'job_seeker') navigate('/jobseeker/dashboard/chats');
    else if (currentUser?.role === 'employer') navigate('/employer/dashboard/chats');
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API}/auth/user/${userId}`, {
          headers: { Authorization: `Bearer ${getToken()}` },
        });
        const data = await res.json();
        if (data.success) {
          setProfile(data.user);
        } else {
          setError(data.message || 'Failed to load profile');
        }
      } catch (err) {
        console.error('Error fetching profile:', err);
        setError('Failed to load profile');
      } finally {
        setLoading(false);
      }
    };

    if (userId) fetchProfile();
  }, [userId, getToken]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080C14] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-sky-500/10 mb-4">
            <svg className="animate-spin w-6 h-6 text-sky-500" fill="none" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" opacity="0.25"/>
              <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
            </svg>
          </div>
          <p className="text-slate-400">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-[#080C14] text-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error || 'Profile not found'}</p>
          <button
            onClick={() => navigate(-1)}
            className="px-4 py-2 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/20 text-sky-400 text-sm font-semibold transition-all"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const initials = profile.name?.[0]?.toUpperCase() || 'U';
  const isOwnProfile = currentUser?.id === profile.id || currentUser?.id === profile._id;

  return (
    <div className="min-h-screen bg-[#080C14] text-white">
      <NotificationProvider notifications={notifications} onDismiss={dismissNotif} onOpen={handleOpenNotif} />
      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-sky-500/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-indigo-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Header */}
        <div className="mb-8">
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
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-none">
            {isOwnProfile ? 'Your Profile' : "Applicant's Profile"}
          </h1>
        </div>

        {/* Profile card */}
        <div className="rounded-2xl border border-white/8 bg-[#0D1220] overflow-hidden">
          <div className="p-6 sm:p-8">
            <div className="flex gap-6 items-start flex-col sm:flex-row">
              {/* Avatar */}
              <div className="flex-shrink-0 w-full sm:w-auto sm:flex sm:justify-center">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.name}
                    className="w-32 h-32 sm:w-40 sm:h-40 rounded-2xl object-cover ring-2 ring-sky-500/20 shadow-lg shadow-sky-500/10"
                  />
                ) : (
                  <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-2xl bg-gradient-to-br from-sky-500/20 to-indigo-500/20 border border-sky-500/20 flex items-center justify-center text-6xl font-black text-sky-400">
                    {initials}
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="mb-4">
                  <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight mb-2">
                    {profile.name}
                  </h2>
                  <p className="text-sky-400/80 text-sm font-semibold mb-3">{profile.email}</p>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs font-bold uppercase tracking-wider">
                    <span className="w-2 h-2 rounded-full bg-sky-400" />
                    {profile.role?.replace('_', ' ') || 'User'}
                  </span>
                </div>

                {profile.bio && (
                  <div className="mt-6 pt-6 border-t border-white/5">
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-3">Bio</p>
                    <p className="text-slate-300 leading-relaxed">{profile.bio}</p>
                  </div>
                )}

                {isOwnProfile && (
                  <div className="mt-6 pt-6 border-t border-white/5">
                    <button
                      onClick={() => navigate('/profile')}
                      className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-sm font-semibold transition-all shadow-lg shadow-sky-500/30"
                    >
                      Edit Profile
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Note */}
        <div className="mt-8 p-4 rounded-xl bg-slate-500/5 border border-slate-500/20 text-center">
          <p className="text-xs text-slate-500">
            {isOwnProfile
              ? 'This is how others see your profile.'
              : 'This profile is read-only. You cannot edit this user\'s information.'}
          </p>
        </div>
      </div>
    </div>
  );
}
