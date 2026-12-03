import React, { useState } from 'react';
import { BookOpen, CheckCircle2, ExternalLink, Loader2, Plus, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { safeExternalUrl } from '../../lib/utils';
import { MarkdownBlock } from '../ui/MarkdownBlock';

export function LearnModule() {
  const { workspace, apiFetch, refreshWorkspace } = useAuth();
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState('All');

  // Skill Add
  const [skillName, setSkillName] = useState('');
  const [skillLevel, setSkillLevel] = useState('Beginner');

  // AI Tutor
  const [tutorMode, setTutorMode] = useState<'explain' | 'exercise' | 'debug' | 'revision' | 'next_steps'>('explain');
  const [topic, setTopic] = useState('');
  const [context, setContext] = useState('');
  const [tutorReply, setTutorReply] = useState('');
  const [tutorLoading, setTutorLoading] = useState(false);

  if (!workspace) return null;

  const { skills, catalog } = workspace;
  const completedResourceIds = new Set(
    catalog.learningProgress.filter((p) => p.status === 'completed').map((p) => p.resourceId)
  );

  const categories = ['All', ...Array.from(new Set(catalog.learningResources.map((r) => r.category)))];
  const filteredResources = catalog.learningResources.filter((r) => {
    const catOk = categoryFilter === 'All' || r.category === categoryFilter;
    const diffOk = difficultyFilter === 'All' || r.difficulty === difficultyFilter;
    return catOk && diffOk;
  });

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillName.trim()) return;
    await apiFetch('/api/skills', {
      method: 'POST',
      body: JSON.stringify({ name: skillName.trim(), category: 'Engineering', proficiencyLevel: skillLevel }),
    });
    setSkillName('');
    await refreshWorkspace();
  };

  const handleUpdateSkill = async (id: string, progressPercent: number) => {
    const level = progressPercent >= 75 ? 'Advanced' : progressPercent >= 40 ? 'Intermediate' : 'Beginner';
    await apiFetch(`/api/skills/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ progressPercent, proficiencyLevel: level }),
    });
    await refreshWorkspace();
  };

  const toggleResourceComplete = async (resourceId: string) => {
    const isDone = completedResourceIds.has(resourceId);
    await apiFetch('/api/learning/progress', {
      method: 'POST',
      body: JSON.stringify({ resourceId, status: isDone ? 'in_progress' : 'completed' }),
    });
    await refreshWorkspace();
  };

  const runTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setTutorLoading(true);
    try {
      const res = await apiFetch<{ reply: string }>('/api/ai/learn', {
        method: 'POST',
        body: JSON.stringify({ mode: tutorMode, topic: topic.trim(), context }),
      });
      setTutorReply(res.reply);
    } finally {
      setTutorLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#FFB703]">Module 03 · Learn &amp; Upskill</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white">Structured Skills &amp; Verified Learning</h1>
        <p className="mt-1 text-sm text-[#9CA3AF]">
          Track your skill progression, study from verified official documentation, and use the AI tutor for explanations, debugging, or targeted exercises.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Skills Tracker + Verified Resources */}
        <div className="space-y-6 lg:col-span-7">
          {/* Student Skills */}
          <div className="rounded-xl border border-white/8 bg-[#13151B] p-6">
            <h2 className="font-display text-base font-semibold text-white">Your Skill Matrix</h2>
            <form onSubmit={handleAddSkill} className="mt-4 flex flex-wrap gap-2">
              <input
                type="text"
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                placeholder="Add skill (e.g. TypeScript, SQL)"
                className="flex-1 min-w-[160px] rounded-lg border border-white/10 bg-[#0B0C10] px-3.5 py-2 text-sm text-white"
              />
              <select
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#0B0C10] px-3 py-2 text-xs text-white"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#181B23] px-3.5 py-2 text-xs font-medium text-white hover:border-[#FF7A33] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Track Skill</span>
              </button>
            </form>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {skills.map((sk) => (
                <div key={sk.id} className="rounded-lg border border-white/8 bg-[#0B0C10] p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{sk.name}</span>
                    <span className="font-mono text-[#FFB703] tabular-nums">{sk.progressPercent}%</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#8E95A3]">
                    {sk.category} · {sk.proficiencyLevel}
                  </p>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={sk.progressPercent}
                    onChange={(e) => handleUpdateSkill(sk.id, Number(e.target.value))}
                    className="mt-2.5 w-full accent-[#FF7A33] cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Curated Verified Resources */}
          <div className="rounded-xl border border-white/8 bg-[#13151B] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">Verified Learning Resources</h2>
                <p className="text-xs text-[#8E95A3]">Official documentation &amp; trusted free curricula only</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#0B0C10] px-2.5 py-1.5 text-xs text-white"
                >
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#0B0C10] px-2.5 py-1.5 text-xs text-white"
                >
                  <option>All</option>
                  <option>Beginner</option>
                  <option>Intermediate</option>
                </select>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {filteredResources.map((res) => {
                const done = completedResourceIds.has(res.id);
                const href = safeExternalUrl(res.url);
                return (
                  <div key={res.id} className="rounded-lg border border-white/8 bg-[#0B0C10] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] text-[#8E95A3]">
                          {res.provider} · {res.resourceType} · {res.difficulty} ·{' '}
                          <span className="font-mono tabular-nums">{res.estimatedMinutes}m</span>
                        </p>
                        <h3 className="mt-1 text-sm font-semibold text-white">{res.title}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">{res.description}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => toggleResourceComplete(res.id)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                            done
                              ? 'border-[#10B981]/50 bg-[#10B981]/15 text-[#10B981]'
                              : 'border-white/12 bg-[#13151B] text-[#C7CAD3] hover:text-white'
                          }`}
                        >
                          {done ? 'Completed' : 'Mark Done'}
                        </button>
                        {href && (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-[#13151B] px-2.5 py-1 text-xs text-white hover:border-[#FF7A33]"
                          >
                            <span>Open</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: AI Learning Coach */}
        <div className="lg:col-span-5">
          <div className="sticky top-20 rounded-xl border border-white/10 bg-[#13151B] p-6">
            <div className="flex items-center gap-2.5 border-b border-white/8 pb-4">
              <BookOpen className="h-4 w-4 text-[#FF7A33]" />
              <div>
                <h2 className="font-display text-base font-semibold text-white">AI Concept &amp; Practice Coach</h2>
                <p className="text-xs text-[#8E95A3]">Explain topics, debug errors, or generate exercises</p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5 rounded-lg border border-white/8 bg-[#0B0C10] p-1">
              {(
                [
                  ['explain', 'Explain'],
                  ['exercise', 'Exercises'],
                  ['debug', 'Debug Error'],
                  ['revision', 'Revision'],
                  ['next_steps', 'Next Step'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setTutorMode(key)}
                  className={`flex-1 rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    tutorMode === key ? 'bg-[#181B23] text-white' : 'text-[#8E95A3] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={runTutor} className="mt-4 space-y-3">
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Topic (e.g. SQL Joins, React useEffect, Async/Await)"
                className="w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white focus:border-[#FF7A33] focus:outline-none"
              />
              <textarea
                rows={3}
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder={
                  tutorMode === 'debug'
                    ? 'Paste your error message or code snippet here...'
                    : 'Optional: what part feels confusing or what level are you aiming for?'
                }
                className="w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white focus:border-[#FF7A33] focus:outline-none"
              />
              <button
                type="submit"
                disabled={tutorLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#FF4D6D] to-[#FF7A33] py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {tutorLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>{tutorLoading ? 'Thinking…' : 'Generate Study Guide'}</span>
              </button>
            </form>

            {tutorReply && (
              <div className="mt-5 max-h-[420px] overflow-y-auto rounded-lg border border-white/8 bg-[#0B0C10] p-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#10B981]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Study Output</span>
                </div>
                <MarkdownBlock content={tutorReply} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
