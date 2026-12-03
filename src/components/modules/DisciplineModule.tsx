import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Circle, Flame, Loader2, Pause, Play, Plus, RefreshCw, RotateCcw, Sparkles, Timer, Trash2 } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { MarkdownBlock } from '../ui/MarkdownBlock';

export function DisciplineModule() {
  const { workspace, apiFetch, refreshWorkspace } = useAuth();

  // Focus Timer
  const [presetMinutes, setPresetMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [focusTopic, setFocusTopic] = useState('Deep Skill Practice');
  const [loggingFocus, setLoggingFocus] = useState(false);

  // Tasks & Study Schedule
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCategory, setTaskCategory] = useState('Learning');
  const [taskPriority, setTaskPriority] = useState('High');
  const [scheduledTime, setScheduledTime] = useState('18:00');

  // Habit & Journal
  const [habitName, setHabitName] = useState('30 mins focused building');
  const [journalEntry, setJournalEntry] = useState('');
  const [mood, setMood] = useState('Focused');
  const [loggingHabit, setLoggingHabit] = useState(false);

  // Weekly AI Summary
  const [weeklySummary, setWeeklySummary] = useState('');
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [restartMessage, setRestartMessage] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  if (!workspace) return null;

  const { profile, tasks, focusSessions, habitRecords, achievements } = workspace;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedClock = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const selectPreset = (m: number) => {
    setRunning(false);
    setPresetMinutes(m);
    setSecondsLeft(m * 60);
  };

  const logCompletedSession = async () => {
    setLoggingFocus(true);
    try {
      const elapsedMinutes = Math.max(5, Math.round((presetMinutes * 60 - secondsLeft) / 60) || presetMinutes);
      await apiFetch('/api/focus-sessions', {
        method: 'POST',
        body: JSON.stringify({ topic: focusTopic.trim() || 'Focused Study', durationMinutes: elapsedMinutes }),
      });
      setRunning(false);
      setSecondsLeft(presetMinutes * 60);
      await refreshWorkspace();
    } finally {
      setLoggingFocus(false);
    }
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await apiFetch('/api/tasks', {
      method: 'POST',
      body: JSON.stringify({
        title: taskTitle.trim(),
        category: taskCategory,
        priority: taskPriority,
        scheduledTime,
      }),
    });
    setTaskTitle('');
    await refreshWorkspace();
  };

  const toggleTask = async (id: string, isCompleted: boolean) => {
    await apiFetch(`/api/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isCompleted: !isCompleted }),
    });
    await refreshWorkspace();
  };

  const deleteTask = async (id: string) => {
    await apiFetch(`/api/tasks/${id}`, { method: 'DELETE' });
    await refreshWorkspace();
  };

  const submitHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitName.trim()) return;
    setLoggingHabit(true);
    try {
      await apiFetch('/api/habits', {
        method: 'POST',
        body: JSON.stringify({ habitName: habitName.trim(), journalEntry: journalEntry.trim(), mood }),
      });
      setJournalEntry('');
      await refreshWorkspace();
    } finally {
      setLoggingHabit(false);
    }
  };

  const generateSummary = async () => {
    setLoadingSummary(true);
    try {
      const res = await apiFetch<{ summary: string }>('/api/ai/weekly-summary', { method: 'POST' });
      setWeeklySummary(res.summary);
    } finally {
      setLoadingSummary(false);
    }
  };

  // 7-day consistency chart
  const consistencyData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86_400_000);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString(undefined, { weekday: 'short' });
    const focusMins = focusSessions
      .filter((s) => s.startedAt.slice(0, 10) === iso)
      .reduce((acc, s) => acc + s.durationMinutes, 0);
    const habitCount = habitRecords.filter((h) => h.recordDate === iso).length;
    return { day: label, focusMins, checkIns: habitCount * 15 };
  });

  const completedToday = tasks.filter((t) => t.isCompleted).length;
  const totalFocusMins = focusSessions.reduce((a, b) => a + b.durationMinutes, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#10B981]">Career Discipline Engine</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white">Focus, Habits &amp; Healthy Consistency</h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Build sustainable daily study rhythms without burnout. Missed a day? Use a calm restart anytime.
          </p>
        </div>

        <button
          onClick={() => setRestartMessage((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#13151B] px-3.5 py-2 text-xs font-medium text-[#E5E7EB] hover:border-[#10B981]/60 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#10B981]" />
          <span>Fresh Restart Option</span>
        </button>
      </div>

      {restartMessage && (
        <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-4 text-xs leading-relaxed text-[#D1FAE5]">
          Missing a day is normal when balancing classes, exams, or life. Start with just one 15-minute focus block today—your personal best ({profile.longestStreak} days) and earned XP ({profile.xpPoints} XP) are never taken away.
        </div>
      )}

      {/* Top Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-white/8 bg-[#13151B] p-5">
          <p className="text-xs text-[#9CA3AF]">Experience Points</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#FFB703] tabular-nums">{profile.xpPoints} XP</p>
        </div>
        <div className="rounded-xl border border-white/8 bg-[#13151B] p-5">
          <p className="text-xs text-[#9CA3AF]">Active Consistency</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#10B981] tabular-nums">
            {profile.currentStreak} days
          </p>
          <p className="mt-1 text-[11px] text-[#8E95A3]">Personal best: {profile.longestStreak} days</p>
        </div>
        <div className="rounded-xl border border-white/8 bg-[#13151B] p-5">
          <p className="text-xs text-[#9CA3AF]">Deep Focus Logged</p>
          <p className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">{totalFocusMins} mins</p>
          <p className="mt-1 text-[11px] text-[#8E95A3]">{focusSessions.length} completed sessions</p>
        </div>
        <div className="rounded-xl border border-white/8 bg-[#13151B] p-5">
          <p className="text-xs text-[#9CA3AF]">Task Completion</p>
          <p className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
            {completedToday}/{tasks.length}
          </p>
          <p className="mt-1 text-[11px] text-[#8E95A3]">{achievements.length} badges unlocked</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Focus Timer + Study Schedule & Tasks */}
        <div className="space-y-6 lg:col-span-6">
          {/* Focus Timer */}
          <div className="rounded-xl border border-white/10 bg-[#13151B] p-6">
            <div className="flex items-center justify-between border-b border-white/8 pb-4">
              <div className="flex items-center gap-2">
                <Timer className="h-4 w-4 text-[#FF7A33]" />
                <h2 className="font-display text-base font-semibold text-white">Focus Timer</h2>
              </div>
              <div className="flex gap-1.5">
                {[15, 25, 50].map((m) => (
                  <button
                    key={m}
                    onClick={() => selectPreset(m)}
                    className={`rounded-md border px-2.5 py-1 font-mono text-xs cursor-pointer ${
                      presetMinutes === m
                        ? 'border-[#FF7A33] bg-[#FF7A33]/15 text-white'
                        : 'border-white/10 bg-[#0B0C10] text-[#8E95A3]'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div className="py-6 text-center">
              <div className="font-mono text-5xl font-bold tracking-tight text-white tabular-nums">
                {formattedClock}
              </div>
              <input
                type="text"
                value={focusTopic}
                onChange={(e) => setFocusTopic(e.target.value)}
                placeholder="What are you focusing on?"
                className="mt-4 w-full max-w-sm rounded-lg border border-white/10 bg-[#0B0C10] px-3.5 py-2 text-center text-xs text-white"
              />

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => setRunning((r) => !r)}
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#FF4D6D] to-[#FF7A33] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                >
                  {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{running ? 'Pause' : 'Start Focus'}</span>
                </button>
                <button
                  onClick={() => selectPreset(presetMinutes)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#0B0C10] px-4 py-2.5 text-xs text-[#C7CAD3] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  onClick={logCompletedSession}
                  disabled={loggingFocus}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#10B981]/50 bg-[#10B981]/10 px-4 py-2.5 text-xs font-semibold text-[#10B981] hover:bg-[#10B981]/20 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{loggingFocus ? 'Saving…' : 'Log & Claim XP'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Daily Schedule & Task Queue */}
          <div className="rounded-xl border border-white/10 bg-[#13151B] p-6">
            <h2 className="font-display text-base font-semibold text-white">Personal Study Schedule &amp; Goals</h2>
            <form onSubmit={addTask} className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Study goal or daily task..."
                className="sm:col-span-5 rounded-lg border border-white/10 bg-[#0B0C10] px-3 py-2 text-xs text-white"
              />
              <select
                value={taskCategory}
                onChange={(e) => setTaskCategory(e.target.value)}
                className="sm:col-span-3 rounded-lg border border-white/10 bg-[#0B0C10] px-2 py-2 text-xs text-white"
              >
                <option>Learning</option>
                <option>Project</option>
                <option>Interview</option>
                <option>Discipline</option>
              </select>
              <input
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="sm:col-span-2 rounded-lg border border-white/10 bg-[#0B0C10] px-2 py-2 font-mono text-xs text-white"
              />
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-[#181B23] border border-white/12 py-2 text-xs font-medium text-white hover:border-[#FF7A33] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </form>

            <div className="mt-4 space-y-2 max-h-72 overflow-y-auto">
              {tasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-lg border border-white/6 bg-[#0B0C10] px-3.5 py-2.5"
                >
                  <button
                    onClick={() => toggleTask(t.id, t.isCompleted)}
                    className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
                  >
                    {t.isCompleted ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-[#6B7280]" />
                    )}
                    <div className="min-w-0">
                      <p className={`truncate text-xs font-medium ${t.isCompleted ? 'text-[#6B7280] line-through' : 'text-white'}`}>
                        {t.title}
                      </p>
                      <p className="font-mono text-[10px] text-[#8E95A3] tabular-nums">
                        {t.scheduledTime || 'Flexible'} · {t.category} · +{t.xpReward} XP
                      </p>
                    </div>
                  </button>
                  <button
                    onClick={() => deleteTask(t.id)}
                    className="ml-2 text-[#6B7280] hover:text-[#FF4D6D] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Habit Check-in, Progress Journal, Badges & Weekly AI Summary */}
        <div className="space-y-6 lg:col-span-6">
          {/* Weekly Consistency Chart */}
          <div className="rounded-xl border border-white/10 bg-[#13151B] p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-white">Weekly Consistency Analytics</h2>
                <p className="text-xs text-[#8E95A3]">Daily focus minutes &amp; habit momentum</p>
              </div>
              <Flame className="h-4 w-4 text-[#FF7A33]" />
            </div>
            <div className="mt-4 h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={consistencyData}>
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
                  <Area type="monotone" dataKey="focusMins" stroke="#FF7A33" fill="#FF7A33" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Daily Habit & Journal */}
          <form onSubmit={submitHabit} className="rounded-xl border border-white/10 bg-[#13151B] p-6 space-y-3">
            <h2 className="font-display text-base font-semibold text-white">Habit Check-in &amp; Daily Progress Journal</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={habitName}
                onChange={(e) => setHabitName(e.target.value)}
                placeholder="Daily habit (e.g. Read docs 20m)"
                className="rounded-lg border border-white/10 bg-[#0B0C10] px-3 py-2 text-xs text-white"
              />
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#0B0C10] px-3 py-2 text-xs text-white"
              >
                <option>Focused</option>
                <option>Energized</option>
                <option>Steady</option>
                <option>Tired but showed up</option>
              </select>
            </div>
            <textarea
              rows={2}
              value={journalEntry}
              onChange={(e) => setJournalEntry(e.target.value)}
              placeholder="What did you learn, build, or unblock today?"
              className="w-full rounded-lg border border-white/10 bg-[#0B0C10] px-3.5 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={loggingHabit}
              className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#181B23] px-4 py-2 text-xs font-semibold text-white hover:border-[#10B981] cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
              <span>{loggingHabit ? 'Logging…' : 'Log Habit & Journal (+20 XP)'}</span>
            </button>

            {habitRecords.length > 0 && (
              <div className="mt-3 space-y-2 border-t border-white/8 pt-3 max-h-36 overflow-y-auto">
                {habitRecords.slice(0, 4).map((h) => (
                  <div key={h.id} className="text-xs text-[#C7CAD3]">
                    <span className="font-mono text-[11px] text-[#8E95A3]">{h.recordDate}</span> ·{' '}
                    <span className="font-medium text-white">{h.habitName}</span>
                    {h.journalEntry && <p className="mt-0.5 text-[11px] text-[#9CA3AF]">{h.journalEntry}</p>}
                  </div>
                ))}
              </div>
            )}
          </form>

          {/* Badges + AI Weekly Reflection */}
          <div className="rounded-xl border border-white/10 bg-[#13151B] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#FFB703]" />
                <h2 className="font-display text-base font-semibold text-white">Badges &amp; Weekly Reflection</h2>
              </div>
              <button
                onClick={generateSummary}
                disabled={loadingSummary}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF7A33]/50 bg-[#FF7A33]/10 px-3 py-1.5 text-xs font-semibold text-[#FFB703] hover:bg-[#FF7A33]/20 cursor-pointer"
              >
                {loadingSummary ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>AI Weekly Summary</span>
              </button>
            </div>

            {achievements.length > 0 && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {achievements.map((ach) => (
                  <div key={ach.id} className="rounded-lg border border-white/8 bg-[#0B0C10] p-3">
                    <p className="text-xs font-semibold text-[#FFB703]">{ach.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#9CA3AF]">{ach.description}</p>
                  </div>
                ))}
              </div>
            )}

            {weeklySummary && (
              <div className="rounded-lg border border-white/8 bg-[#0B0C10] p-4">
                <MarkdownBlock content={weeklySummary} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
