import React, { useState } from 'react';
import { CheckCircle2, Circle, Edit3, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { RoadmapMilestone } from '../../types/careeros';

const PRESET_ROLES = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'AI/ML Engineer',
  'Data Analyst',
  'Cybersecurity Analyst',
  'UI/UX Designer',
  'Cloud Engineer',
];

export function RoadmapModule() {
  const { workspace, apiFetch, refreshWorkspace } = useAuth();
  const [targetRole, setTargetRole] = useState(workspace?.profile.targetGoal || 'Full Stack Developer');
  const [experienceLevel, setExperienceLevel] = useState(workspace?.preferences?.experienceLevel || 'Beginner');
  const [weeklyHours, setWeeklyHours] = useState(workspace?.preferences?.weeklyStudyHours || 10);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add custom milestone state
  const [newTitle, setNewTitle] = useState('');
  const [newStage, setNewStage] = useState('Core Skills');
  const [newWeek, setNewWeek] = useState(1);
  const [newHours, setNewHours] = useState(6);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editHours, setEditHours] = useState(8);

  if (!workspace) return null;

  const { activeRoadmap, milestones } = workspace;
  const completedCount = milestones.filter((m) => m.isCompleted).length;
  const progressPct = milestones.length > 0 ? Math.round((completedCount / milestones.length) * 100) : 0;

  const handleGenerateRoadmap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetRole.trim()) return;
    setGenerating(true);
    setError(null);
    try {
      await apiFetch('/api/ai/roadmap', {
        method: 'POST',
        body: JSON.stringify({
          targetRole: targetRole.trim(),
          experienceLevel,
          weeklyHours,
          currentSkills: workspace.skills.map((s) => s.name),
          educationalStage: workspace.profile.educationalStage,
        }),
      });
      await refreshWorkspace();
    } catch (err: any) {
      setError(err.message || 'Failed to generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const toggleMilestone = async (m: RoadmapMilestone) => {
    await apiFetch(`/api/milestones/${m.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isCompleted: !m.isCompleted }),
    });
    await refreshWorkspace();
  };

  const addCustomMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoadmap || !newTitle.trim()) return;
    await apiFetch(`/api/roadmaps/${activeRoadmap.id}/milestones`, {
      method: 'POST',
      body: JSON.stringify({
        title: newTitle.trim(),
        stage: newStage,
        weekNumber: newWeek,
        estimatedHours: newHours,
      }),
    });
    setNewTitle('');
    await refreshWorkspace();
  };

  const saveEdit = async (id: string) => {
    await apiFetch(`/api/milestones/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: editTitle, estimatedHours: editHours }),
    });
    setEditingId(null);
    await refreshWorkspace();
  };

  const deleteMilestone = async (id: string) => {
    await apiFetch(`/api/milestones/${id}`, { method: 'DELETE' });
    await refreshWorkspace();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#FF7A33]">Module 02 · Roadmap</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white">Personalized Career Roadmap</h1>
        <p className="mt-1 text-sm text-[#9CA3AF]">
          Convert your career goal into structured weekly stages calibrated to your experience and study hours. Edit, reorder, or check off milestones anytime.
        </p>
      </div>

      {/* Generator Bar */}
      <form
        onSubmit={handleGenerateRoadmap}
        className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-[#13151B] p-5 lg:grid-cols-12 lg:items-end"
      >
        <div className="lg:col-span-4">
          <label className="block text-xs font-medium text-[#C7CAD3]">Career Goal (Preset or Custom)</label>
          <input
            list="role-presets"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g. Full Stack Developer"
            className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white focus:border-[#FF7A33] focus:outline-none"
          />
          <datalist id="role-presets">
            {PRESET_ROLES.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </div>

        <div className="lg:col-span-3">
          <label className="block text-xs font-medium text-[#C7CAD3]">Current Experience</label>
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

        <div className="lg:col-span-2">
          <label className="block text-xs font-medium text-[#C7CAD3]">Hours / Week</label>
          <input
            type="number"
            min={2}
            max={60}
            value={weeklyHours}
            onChange={(e) => setWeeklyHours(Number(e.target.value))}
            className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2 font-mono text-sm text-white tabular-nums"
          />
        </div>

        <div className="lg:col-span-3">
          <button
            type="submit"
            disabled={generating}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#FF4D6D] to-[#FF7A33] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{generating ? 'Building Plan…' : 'Generate AI Roadmap'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-lg border border-[#FF4D6D]/40 bg-[#FF4D6D]/10 px-4 py-3 text-xs text-[#FFB3C1]">
          {error}
        </div>
      )}

      {/* Active Roadmap Timeline */}
      {activeRoadmap ? (
        <div className="rounded-xl border border-white/10 bg-[#13151B] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-5">
            <div>
              <h2 className="font-display text-xl font-bold text-white">{activeRoadmap.title}</h2>
              <p className="mt-1 text-xs text-[#9CA3AF]">
                {activeRoadmap.targetRole} · {activeRoadmap.experienceLevel} ·{' '}
                <span className="font-mono tabular-nums">{activeRoadmap.weeklyHours}h/week</span> · Est.{' '}
                <span className="font-mono tabular-nums">{activeRoadmap.estimatedWeeks} weeks</span>
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-lg font-bold text-[#10B981] tabular-nums">{progressPct}% Complete</p>
              <p className="font-mono text-xs text-[#8E95A3] tabular-nums">
                {completedCount} of {milestones.length} milestones
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {milestones.map((m) => (
              <div
                key={m.id}
                className="rounded-lg border border-white/8 bg-[#0B0C10] p-4 transition-colors hover:border-white/15"
              >
                {editingId === m.id ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="flex-1 rounded border border-white/15 bg-[#13151B] px-3 py-1.5 text-sm text-white"
                    />
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={editHours}
                      onChange={(e) => setEditHours(Number(e.target.value))}
                      className="w-20 rounded border border-white/15 bg-[#13151B] px-2.5 py-1.5 font-mono text-xs text-white tabular-nums"
                    />
                    <button
                      onClick={() => saveEdit(m.id)}
                      className="rounded bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-[#0B0C10] cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="rounded border border-white/10 px-3 py-1.5 text-xs text-[#9CA3AF] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => toggleMilestone(m)}
                        className="mt-0.5 shrink-0 cursor-pointer"
                        aria-label={`Toggle ${m.title}`}
                      >
                        {m.isCompleted ? (
                          <CheckCircle2 className="h-5 w-5 text-[#10B981]" />
                        ) : (
                          <Circle className="h-5 w-5 text-white/25 hover:text-[#FF7A33]" />
                        )}
                      </button>
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#FFB703]">
                          <span>{m.stage}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">Week {m.weekNumber}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[#8E95A3] tabular-nums">{m.estimatedHours} hrs</span>
                        </div>
                        <h3
                          className={`mt-1 text-sm font-semibold ${
                            m.isCompleted ? 'text-[#8E95A3] line-through' : 'text-white'
                          }`}
                        >
                          {m.title}
                        </h3>
                        {m.description && (
                          <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">{m.description}</p>
                        )}
                        {m.dependencies && m.dependencies.length > 0 && (
                          <p className="mt-1.5 text-[11px] text-[#6B7280]">
                            Prerequisites: {m.dependencies.join(', ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => {
                          setEditingId(m.id);
                          setEditTitle(m.title);
                          setEditHours(m.estimatedHours);
                        }}
                        className="rounded p-1.5 text-[#8E95A3] hover:bg-white/5 hover:text-white cursor-pointer"
                        title="Edit milestone"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => deleteMilestone(m.id)}
                        className="rounded p-1.5 text-[#8E95A3] hover:bg-[#FF4D6D]/10 hover:text-[#FF4D6D] cursor-pointer"
                        title="Delete milestone"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Add Custom Milestone */}
          <form onSubmit={addCustomMilestone} className="mt-6 flex flex-wrap gap-3 border-t border-white/8 pt-5">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Add custom milestone..."
              className="flex-1 min-w-[200px] rounded-lg border border-white/10 bg-[#0B0C10] px-3.5 py-2 text-sm text-white"
            />
            <select
              value={newStage}
              onChange={(e) => setNewStage(e.target.value)}
              className="rounded-lg border border-white/10 bg-[#0B0C10] px-3 py-2 text-xs text-white"
            >
              <option>Foundation</option>
              <option>Core Skills</option>
              <option>Project Build</option>
              <option>Career Readiness</option>
            </select>
            <input
              type="number"
              min={1}
              max={52}
              value={newWeek}
              onChange={(e) => setNewWeek(Number(e.target.value))}
              className="w-20 rounded-lg border border-white/10 bg-[#0B0C10] px-3 py-2 font-mono text-xs text-white tabular-nums"
              title="Week number"
            />
            <input
              type="number"
              min={1}
              max={80}
              value={newHours}
              onChange={(e) => setNewHours(Number(e.target.value))}
              className="w-20 rounded-lg border border-white/10 bg-[#0B0C10] px-3 py-2 font-mono text-xs text-white tabular-nums"
              title="Estimated hours"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#181B23] px-4 py-2 text-xs font-medium text-white hover:border-[#FF7A33] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Milestone</span>
            </button>
          </form>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-white/12 bg-[#13151B]/50 p-10 text-center">
          <p className="text-sm text-[#9CA3AF]">Generate a personalized roadmap above to view your weekly milestones.</p>
        </div>
      )}
    </div>
  );
}
