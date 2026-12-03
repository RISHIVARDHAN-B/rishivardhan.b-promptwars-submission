import React, { useState } from 'react';
import { Bell, CheckCircle2, Loader2, Save, Trash2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatShortDate } from '../lib/utils';
import { AppRoute } from '../types/careeros';

export function NotificationsView({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { workspace, apiFetch, refreshWorkspace } = useAuth();
  if (!workspace) return null;

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    await refreshWorkspace();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Notifications</h1>
          <p className="text-sm text-[#9CA3AF]">Milestones, XP rewards, and study reminders.</p>
        </div>
        <button
          onClick={markAllRead}
          className="rounded-lg border border-white/12 bg-[#13151B] px-4 py-2 text-xs font-medium text-white hover:border-[#FF7A33] cursor-pointer"
        >
          Mark All Read
        </button>
      </div>

      <div className="space-y-2.5">
        {workspace.notifications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/12 p-10 text-center text-sm text-[#8E95A3]">
            <Bell className="mx-auto mb-2 h-7 w-7 text-[#6B7280]" />
            No notifications yet.
          </div>
        ) : (
          workspace.notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => onNavigate((n.actionUrl as AppRoute) || 'dashboard')}
              className={`flex items-start justify-between gap-4 rounded-xl border p-4 cursor-pointer transition-colors ${
                n.isRead
                  ? 'border-white/6 bg-[#13151B]/60 text-[#9CA3AF]'
                  : 'border-[#FF7A33]/35 bg-[#13151B] text-white'
              }`}
            >
              <div>
                <p className="text-sm font-semibold">{n.title}</p>
                <p className="mt-1 text-xs text-[#9CA3AF]">{n.message}</p>
              </div>
              <span className="font-mono text-[11px] text-[#6B7280] shrink-0">
                {formatShortDate(n.createdAt)}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function ProfileView({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { workspace } = useAuth();
  if (!workspace) return null;
  const { profile, skills, projects, achievements } = workspace;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#13151B] p-6">
        <div className="flex items-center gap-4">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.fullName}
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-full border border-white/15 object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-[#181B23]">
              <User className="h-6 w-6 text-[#FF7A33]" />
            </div>
          )}
          <div>
            <h1 className="font-display text-2xl font-bold text-white">{profile.fullName}</h1>
            <p className="text-xs text-[#9CA3AF]">
              {profile.educationalStage} · {profile.targetGoal || 'Career Explorer'}
            </p>
            <p className="mt-1 font-mono text-xs text-[#FFB703] tabular-nums">
              {profile.xpPoints} XP · {profile.currentStreak}d active streak · {achievements.length} badges
            </p>
          </div>
        </div>

        <button
          onClick={() => onNavigate('settings')}
          className="rounded-lg border border-white/12 bg-[#181B23] px-4 py-2 text-xs font-medium text-white hover:border-[#FF7A33] cursor-pointer"
        >
          Edit Preferences
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-white/8 bg-[#13151B] p-6">
          <h2 className="font-display text-base font-semibold text-white">Tracked Skills ({skills.length})</h2>
          <div className="mt-4 space-y-2.5">
            {skills.map((s) => (
              <div key={s.id} className="flex items-center justify-between text-xs">
                <span className="text-white">{s.name}</span>
                <span className="font-mono text-[#9CA3AF] tabular-nums">
                  {s.proficiencyLevel} · {s.progressPercent}%
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/8 bg-[#13151B] p-6">
          <h2 className="font-display text-base font-semibold text-white">
            Portfolio Projects ({projects.length})
          </h2>
          <div className="mt-4 space-y-2.5">
            {projects.map((p) => (
              <div key={p.id} className="rounded-lg border border-white/6 bg-[#0B0C10] p-3">
                <p className="text-xs font-semibold text-white">{p.title}</p>
                <p className="mt-0.5 text-[11px] text-[#8E95A3]">{p.techStack.join(' · ')}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsView() {
  const { workspace, apiFetch, refreshWorkspace, logout } = useAuth();
  const [fullName, setFullName] = useState(workspace?.profile.fullName || '');
  const [educationalStage, setEducationalStage] = useState(workspace?.profile.educationalStage || 'Undergraduate');
  const [targetGoal, setTargetGoal] = useState(workspace?.profile.targetGoal || '');
  const [weeklyStudyHours, setWeeklyStudyHours] = useState(workspace?.preferences?.weeklyStudyHours || 10);
  const [preferredStudyTime, setPreferredStudyTime] = useState(workspace?.preferences?.preferredStudyTime || 'Evening');
  const [experienceLevel, setExperienceLevel] = useState(workspace?.preferences?.experienceLevel || 'Beginner');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!workspace) return null;

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await apiFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName,
          educationalStage,
          targetGoal,
          weeklyStudyHours,
          preferredStudyTime,
          experienceLevel,
        }),
      });
      await refreshWorkspace();
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const deleteAccountData = async () => {
    setDeleting(true);
    try {
      await apiFetch('/api/account', { method: 'DELETE' });
      await logout();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Account &amp; System Preferences</h1>
        <p className="text-sm text-[#9CA3AF]">Update your learning schedule, career goal, or manage your stored data.</p>
      </div>

      <form onSubmit={saveSettings} className="space-y-4 rounded-xl border border-white/10 bg-[#13151B] p-6">
        {saved && (
          <div className="flex items-center gap-2 rounded-lg border border-[#10B981]/40 bg-[#10B981]/10 px-3.5 py-2.5 text-xs text-[#10B981]">
            <CheckCircle2 className="h-4 w-4" />
            <span>Preferences updated successfully.</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#C7CAD3]">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#C7CAD3]">Educational Stage</label>
            <input
              type="text"
              value={educationalStage}
              onChange={(e) => setEducationalStage(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-[#C7CAD3]">Target Career Goal</label>
            <input
              type="text"
              value={targetGoal}
              onChange={(e) => setTargetGoal(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#C7CAD3]">Study Hours / Week</label>
            <input
              type="number"
              min={1}
              max={60}
              value={weeklyStudyHours}
              onChange={(e) => setWeeklyStudyHours(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 font-mono text-sm text-white tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#C7CAD3]">Experience Level</label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2 text-sm text-white"
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#C7CAD3]">Preferred Study Window</label>
          <select
            value={preferredStudyTime}
            onChange={(e) => setPreferredStudyTime(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2 text-sm text-white"
          >
            <option>Morning</option>
            <option>Afternoon</option>
            <option>Evening</option>
            <option>Late Night</option>
            <option>Weekends</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#FF4D6D] to-[#FF7A33] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          <span>{saving ? 'Saving…' : 'Save Preferences'}</span>
        </button>
      </form>

      {/* Account Data Deletion */}
      <div className="rounded-xl border border-[#FF4D6D]/30 bg-[#13151B] p-6">
        <h2 className="font-display text-base font-semibold text-white">Privacy &amp; Data Deletion</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
          Permanently remove your profile, roadmaps, tasks, projects, resumes, and chat history from CareerOS PostgreSQL storage.
        </p>

        {!confirmDelete ? (
          <button
            onClick={() => setConfirmDelete(true)}
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#FF4D6D]/40 bg-[#FF4D6D]/10 px-4 py-2 text-xs font-semibold text-[#FFB3C1] hover:bg-[#FF4D6D]/20 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete My CareerOS Data</span>
          </button>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              onClick={deleteAccountData}
              disabled={deleting}
              className="rounded-lg bg-[#FF4D6D] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              {deleting ? 'Deleting…' : 'Confirm Permanent Deletion'}
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className="rounded-lg border border-white/12 px-4 py-2 text-xs text-[#9CA3AF] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
