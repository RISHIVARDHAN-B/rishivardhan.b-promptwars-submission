import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Circle,
  Compass,
  FolderKanban,
  Map as MapIcon,
  Plus,
  Sparkles,
  Timer,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { AppRoute } from '../types/careeros';
import { safeExternalUrl } from '../lib/utils';

interface DashboardHomeProps {
  onNavigate: (route: AppRoute) => void;
}

export function DashboardHome({ onNavigate }: DashboardHomeProps) {
  const { workspace, apiFetch, refreshWorkspace } = useAuth();
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [addingTask, setAddingTask] = useState(false);

  if (!workspace || !workspace.profile) return null;

  const { profile, preferences, activeRoadmap, milestones, tasks, skills, projects, applications, focusSessions, catalog } =
    workspace;

  const completedMilestones = milestones.filter((m) => m.isCompleted).length;
  const roadmapPct = milestones.length > 0 ? Math.round((completedMilestones / milestones.length) * 100) : 0;

  const pendingTasks = tasks.filter((t) => !t.isCompleted);
  const completedTasks = tasks.filter((t) => t.isCompleted);

  const totalFocusMinutes = focusSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const weeklyTargetMinutes = (preferences?.weeklyStudyHours || 10) * 60;
  const weeklyProgressPct = Math.min(100, Math.round((totalFocusMinutes / Math.max(60, weeklyTargetMinutes)) * 100));

  // Build 7-day activity chart from real focus sessions and tasks
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86_400_000);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString(undefined, { weekday: 'short' });
    const mins = focusSessions
      .filter((s) => s.startedAt.slice(0, 10) === iso)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    return { day: label, minutes: mins };
  });

  const handleToggleTask = async (taskId: string, current: boolean) => {
    await apiFetch(`/api/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isCompleted: !current }),
    });
    await refreshWorkspace();
  };

  const handleAddQuickTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTaskTitle.trim()) return;
    setAddingTask(true);
    try {
      await apiFetch('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title: quickTaskTitle.trim(),
          category: 'Learning',
          priority: 'High',
        }),
      });
      setQuickTaskTitle('');
      await refreshWorkspace();
    } finally {
      setAddingTask(false);
    }
  };

  const upcomingDeadlines = applications.filter((a) => a.nextStepDate).slice(0, 3);
  const recommendedOpps = catalog.opportunities.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Welcome & Goal Banner */}
      <div className="flex flex-col justify-between gap-5 rounded-xl border border-white/10 bg-[#13151B] p-6 lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-[#FFB703]">
            {profile.educationalStage} · {preferences?.weeklyStudyHours || 10} hrs/week study target
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Welcome back, {profile.fullName.split(' ')[0]}
          </h1>
          <p className="mt-1.5 text-sm text-[#9CA3AF]">
            Active career goal:{' '}
            <span className="font-medium text-white">{profile.targetGoal || 'Select a target career path'}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => onNavigate('discipline')}
            className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#181B23] px-4 py-2.5 text-xs font-medium text-white hover:border-[#FF7A33]/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Timer className="h-3.5 w-3.5 text-[#FF7A33]" />
            <span>Start Focus Timer</span>
          </button>
          <button
            onClick={() => onNavigate('agent')}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#FF4D6D] to-[#FF7A33] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <Bot className="h-3.5 w-3.5" />
            <span>Ask AI Career Agent</span>
          </button>
        </div>
      </div>

      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-white/8 bg-[#13151B] p-5">
          <p className="text-xs text-[#9CA3AF]">Roadmap Completion</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold text-white tabular-nums">{roadmapPct}%</span>
            <span className="font-mono text-xs text-[#8E95A3] tabular-nums">
              {completedMilestones}/{milestones.length} stages
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
            <div
              className="h-full bg-gradient-to-r from-[#FF4D6D] to-[#FF7A33] transition-all"
              style={{ width: `${roadmapPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-white/8 bg-[#13151B] p-5">
          <p className="text-xs text-[#9CA3AF]">Consistency &amp; XP</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold text-white tabular-nums">{profile.xpPoints} XP</span>
            <span className="font-mono text-xs text-[#10B981] tabular-nums">
              {profile.currentStreak}d active
            </span>
          </div>
          <p className="mt-3 text-xs text-[#8E95A3]">
            Best streak: <span className="font-mono text-[#C7CAD3] tabular-nums">{profile.longestStreak} days</span>
          </p>
        </div>

        <div className="rounded-xl border border-white/8 bg-[#13151B] p-5">
          <p className="text-xs text-[#9CA3AF]">Focus Time Logged</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold text-white tabular-nums">{totalFocusMinutes}m</span>
            <span className="font-mono text-xs text-[#FFB703] tabular-nums">{weeklyProgressPct}% of target</span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
            <div
              className="h-full bg-[#FFB703] transition-all"
              style={{ width: `${weeklyProgressPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-white/8 bg-[#13151B] p-5">
          <p className="text-xs text-[#9CA3AF]">Active Projects &amp; Skills</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold text-white tabular-nums">{projects.length}</span>
            <span className="font-mono text-xs text-[#8E95A3] tabular-nums">{skills.length} tracked skills</span>
          </div>
          <p className="mt-3 text-xs text-[#8E95A3]">
            {projects.filter((p) => p.isShowcased).length} showcased in portfolio
          </p>
        </div>
      </div>

      {/* Main Bento Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Today's Priorities & Learning Target */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-white/8 bg-[#13151B] p-6">
            <div className="flex items-center justify-between border-b border-white/8 pb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">Today&apos;s Priorities</h2>
                <p className="text-xs text-[#8E95A3]">
                  {pendingTasks.length} remaining · {completedTasks.length} completed
                </p>
              </div>
              <button
                onClick={() => onNavigate('discipline')}
                className="text-xs font-medium text-[#FFB703] hover:underline cursor-pointer"
              >
                Open Discipline Center
              </button>
            </div>

            <form onSubmit={handleAddQuickTask} className="mt-4 flex gap-2">
              <input
                type="text"
                value={quickTaskTitle}
                onChange={(e) => setQuickTaskTitle(e.target.value)}
                placeholder="Add a concrete task for today..."
                className="flex-1 rounded-lg border border-white/10 bg-[#0B0C10] px-3.5 py-2 text-sm text-white placeholder:text-[#6B7280] focus:border-[#FF7A33] focus:outline-none"
              />
              <button
                type="submit"
                disabled={addingTask}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#181B23] px-3.5 py-2 text-xs font-medium text-white hover:border-[#FF7A33]/60 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </form>

            <div className="mt-4 space-y-2">
              {tasks.length === 0 ? (
                <div className="rounded-lg border border-dashed border-white/10 p-6 text-center text-xs text-[#8E95A3]">
                  No tasks queued yet. Add a daily target above or ask your AI Career Agent to plan your week.
                </div>
              ) : (
                tasks.slice(0, 6).map((task) => (
                  <button
                    key={task.id}
                    onClick={() => handleToggleTask(task.id, task.isCompleted)}
                    className="flex w-full items-center justify-between rounded-lg border border-white/6 bg-[#0B0C10] px-3.5 py-2.5 text-left hover:border-white/15 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {task.isCompleted ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-[#6B7280]" />
                      )}
                      <span
                        className={`truncate text-sm ${
                          task.isCompleted ? 'text-[#6B7280] line-through' : 'text-white'
                        }`}
                      >
                        {task.title}
                      </span>
                    </div>
                    <span className="ml-3 shrink-0 font-mono text-[11px] text-[#8E95A3] tabular-nums">
                      {task.category} · +{task.xpReward} XP
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Active Roadmap Timeline Preview */}
          <div className="rounded-xl border border-white/8 bg-[#13151B] p-6">
            <div className="flex items-center justify-between border-b border-white/8 pb-4">
              <div className="flex items-center gap-2.5">
                <MapIcon className="h-4 w-4 text-[#FF7A33]" />
                <div>
                  <h2 className="font-display text-base font-semibold text-white">
                    {activeRoadmap ? activeRoadmap.title : 'Your Career Roadmap'}
                  </h2>
                  <p className="text-xs text-[#8E95A3]">
                    {activeRoadmap
                      ? `${activeRoadmap.experienceLevel} · ~${activeRoadmap.estimatedWeeks} weeks`
                      : 'Generate your first personalized roadmap'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => onNavigate('roadmap')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#FFB703] hover:underline cursor-pointer"
              >
                <span>Manage Roadmap</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {milestones.length === 0 ? (
                <div className="rounded-lg border border-dashed border-white/10 p-6 text-center">
                  <p className="text-xs text-[#9CA3AF]">No roadmap milestones yet.</p>
                  <button
                    onClick={() => onNavigate('roadmap')}
                    className="mt-3 rounded-lg bg-[#181B23] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E222C] cursor-pointer"
                  >
                    Create Roadmap
                  </button>
                </div>
              ) : (
                milestones.slice(0, 4).map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-lg border border-white/6 bg-[#0B0C10] px-4 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${
                          m.isCompleted ? 'text-[#10B981]' : 'text-white/20'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className={`truncate text-sm font-medium ${m.isCompleted ? 'text-[#8E95A3]' : 'text-white'}`}>
                          {m.title}
                        </p>
                        <p className="text-xs text-[#8E95A3]">
                          {m.stage} · Week {m.weekNumber} · {m.estimatedHours}h
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Analytics, Skill Progress, Projects & Opportunities */}
        <div className="space-y-6 lg:col-span-5">
          {/* Weekly Focus Chart */}
          <div className="rounded-xl border border-white/8 bg-[#13151B] p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-white">Weekly Focus Rhythm</h2>
                <p className="text-xs text-[#8E95A3]">Minutes logged across the last 7 days</p>
              </div>
              <span className="font-mono text-xs text-[#FFB703] tabular-nums">{totalFocusMinutes} min total</span>
            </div>

            <div className="mt-4 h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={last7Days}>
                  <XAxis dataKey="day" stroke="#6B7280" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#6B7280" fontSize={11} tickLine={false} axisLine={false} width={28} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B0C10',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#fff',
                    }}
                  />
                  <Bar dataKey="minutes" fill="#FF7A33" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Skill Progress */}
          <div className="rounded-xl border border-white/8 bg-[#13151B] p-6">
            <div className="flex items-center justify-between border-b border-white/8 pb-3">
              <h2 className="font-display text-base font-semibold text-white">Skill Progress</h2>
              <button
                onClick={() => onNavigate('learn')}
                className="text-xs font-medium text-[#FFB703] hover:underline cursor-pointer"
              >
                Upskill
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {skills.length === 0 ? (
                <p className="text-xs text-[#8E95A3]">Add skills in Learn &amp; Upskill to track mastery.</p>
              ) : (
                skills.slice(0, 4).map((sk) => (
                  <div key={sk.id}>
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-white">{sk.name}</span>
                      <span className="font-mono text-[#9CA3AF] tabular-nums">
                        {sk.proficiencyLevel} · {sk.progressPercent}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                      <div
                        className="h-full bg-gradient-to-r from-[#FF4D6D] to-[#FFB703]"
                        style={{ width: `${sk.progressPercent}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Projects, Deadlines & Verified Opportunities */}
          <div className="rounded-xl border border-white/8 bg-[#13151B] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">Upcoming &amp; Opportunities</h2>
              <button
                onClick={() => onNavigate('opportunities')}
                className="text-xs font-medium text-[#FFB703] hover:underline cursor-pointer"
              >
                Explore All
              </button>
            </div>

            {upcomingDeadlines.length > 0 && (
              <div className="space-y-2 border-b border-white/8 pb-3">
                <p className="text-[11px] font-medium text-[#FF4D6D]">Tracked Deadlines</p>
                {upcomingDeadlines.map((app) => (
                  <div key={app.id} className="flex items-center justify-between text-xs">
                    <span className="text-white truncate">{app.roleTitle} · {app.companyName}</span>
                    <span className="font-mono text-[#9CA3AF] tabular-nums shrink-0 ml-2">{app.nextStepDate}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2.5">
              {recommendedOpps.map((opp) => {
                const safeHref = safeExternalUrl(opp.officialUrl);
                return (
                  <div key={opp.id} className="flex items-start justify-between gap-3 rounded-lg border border-white/6 bg-[#0B0C10] p-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">{opp.title}</p>
                      <p className="mt-0.5 text-[11px] text-[#8E95A3]">
                        {opp.organization} · {opp.category}
                      </p>
                    </div>
                    {safeHref && (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 text-[11px] font-medium text-[#FFB703] hover:underline"
                      >
                        Source
                      </a>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                onClick={() => onNavigate('discover')}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#0B0C10] py-2 text-xs font-medium text-[#E5E7EB] hover:border-white/25 cursor-pointer"
              >
                <Compass className="h-3.5 w-3.5 text-[#FF4D6D]" />
                <span>Discover</span>
              </button>
              <button
                onClick={() => onNavigate('projects')}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#0B0C10] py-2 text-xs font-medium text-[#E5E7EB] hover:border-white/25 cursor-pointer"
              >
                <FolderKanban className="h-3.5 w-3.5 text-[#FF7A33]" />
                <span>Projects</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
