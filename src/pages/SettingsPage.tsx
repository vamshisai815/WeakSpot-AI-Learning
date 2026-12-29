import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Moon, Sun, Trash2 } from 'lucide-react';
import { AppLayout } from '@/src/components/AppLayout';
import { ConfirmDialog } from '@/src/components/ConfirmDialog';
import { useAuth } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/contexts/ThemeContext';
import { useToast } from '@/src/contexts/ToastContext';
import { apiRequest } from '@/src/lib/api';
import type { User } from '@/src/types';

export function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      showToast('Name must be at least 2 characters.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await apiRequest<{ user: User }>('/api/users/profile', {
        method: 'PUT',
        body: JSON.stringify({ name: name.trim() }),
      });
      setUser(res.user);
      showToast('Profile updated.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to update profile.',
        'error'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangeTheme = async (next: 'dark' | 'light') => {
    setTheme(next);
    try {
      const res = await apiRequest<{ user: User }>('/api/users/profile', {
        method: 'PUT',
        body: JSON.stringify({ themePreference: next }),
      });
      setUser(res.user);
      showToast(`Switched to ${next} theme.`, 'info');
    } catch {
      // local theme already updated
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    if (!currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await apiRequest('/api/users/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : 'Unable to change password.'
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await apiRequest('/api/users/account', { method: 'DELETE' });
      await logout();
      showToast('Your account and all saved data have been deleted.', 'info');
      navigate('/');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to delete account.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppLayout title="Settings" breadcrumb="Dashboard / Settings">
      <div className="max-w-2xl space-y-6">
        {/* Profile */}
        <section className="p-6 rounded-2xl ws-surface space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Profile Information
          </h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-100 dark:bg-[#0B1120]/60 border border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400"
              />
            </div>

            {user?.createdAt && (
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                Account created: {new Date(user.createdAt).toLocaleDateString()}
              </p>
            )}

            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </section>

        {/* Theme Preferences */}
        <section className="p-6 rounded-2xl ws-surface space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Theme Preference
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Choose your preferred workspace appearance. Saved to your account.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => void handleChangeTheme('dark')}
              className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'border-cyan-400 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Moon className="w-4 h-4" />
              Dark Theme
            </button>
            <button
              type="button"
              onClick={() => void handleChangeTheme('light')}
              className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'border-cyan-400 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Sun className="w-4 h-4" />
              Light Theme
            </button>
          </div>
        </section>

        {/* Change Password */}
        <section className="p-6 rounded-2xl ws-surface space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Change Password
          </h2>
          <form onSubmit={handleChangePassword} className="space-y-4">
            {passwordError && (
              <div className="p-3 rounded-lg border border-red-500/40 bg-red-500/10 text-sm text-red-700 dark:text-red-300">
                {passwordError}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Current Password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingPassword}
              className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </section>

        {/* Session & Data Deletion */}
        <section className="p-6 rounded-2xl ws-surface flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>

          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-red-500/40 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Delete Account &amp; Data
          </button>
        </section>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete account permanently?"
        description="This will immediately delete your profile, study notes, generated questions, practice sessions, attempts, and blind spot records. This cannot be undone."
        confirmLabel="Delete Permanently"
        destructive
        loading={deleting}
        onConfirm={() => void handleDeleteAccount()}
        onCancel={() => setDeleteOpen(false)}
      />
    </AppLayout>
  );
}
