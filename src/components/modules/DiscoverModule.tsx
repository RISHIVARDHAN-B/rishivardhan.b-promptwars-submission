import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Compass, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AppRoute, DiscoveryReport } from '../../types/careeros';

export function DiscoverModule({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { workspace, apiFetch, refreshWorkspace } = useAuth();
  const [interests, setInterests] = useState<string[]>(
    workspace?.interests.map((i) => i.interestName) || ['Problem Solving', 'Web Interfaces']
  );
  const [workStyle, setWorkStyle] = useState(workspace?.preferences?.workStyle || 'Collaborative & Structured');
  const [learningStyle, setLearningStyle] = useState(workspace?.preferences?.learningStyle || 'Hands-on Projects');
  const [enjoyedActivities, setEnjoyedActivities] = useState('');
  const [curiosityAreas, setCuriosityAreas] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creatingGoal, setCreatingGoal] = useState<string | null>(null);

  const report: DiscoveryReport | null = workspace?.preferences?.discoveryReport || null;
  const interestChoices = [
    'Visual Design & UX',
    'Building Web Apps',
    'Data & Patterns',
    'AI & Automation',
    'Security & Systems',
    'Cloud Infrastructure',
    'Open Source Communities',
    'Product Strategy',
  ];

  const toggleInterest = (item: string) => {
    setInterests((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  };

  const runDiscovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiFetch('/api/ai/discover', {
        method: 'POST',
        body: JSON.stringify({
          educationalStage: workspace?.profile.educationalStage || 'Undergraduate',
          interests,
          currentSkills: workspace?.skills.map((s) => s.name) || [],
          workStyle,
          learningStyle,
          enjoyedActivities,
          curiosityAreas,
        }),
      });
      await refreshWorkspace();
    } catch (err: any) {
      setError(err.message || 'Unable to run discovery analysis.');
    } finally {
      setLoading(false);
    }
  };

  const adoptPathwayRoadmap = async (roleTitle: string) => {
    setCreatingGoal(roleTitle);
    setError(null);
    try {
      await apiFetch('/api/ai/roadmap', {
        method: 'POST',
        body: JSON.stringify({
          targetRole: roleTitle,
          experienceLevel: workspace?.preferences?.experienceLevel || 'Beginner',
          weeklyHours: workspace?.preferences?.weeklyStudyHours || 10,
          currentSkills: workspace?.skills.map((s) => s.name) || [],
          educationalStage: workspace?.profile.educationalStage || 'Undergraduate',
        }),
      });
      await refreshWorkspace();
      onNavigate('roadmap');
    } catch (err: any) {
      setError(err.message || 'Could not generate roadmap.');
    } finally {
      setCreatingGoal(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#FF4D6D]">Module 01 · Discover</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white">Career Discovery &amp; Direction</h1>
        <p className="mt-1 text-sm text-[#9CA3AF]">
          Explore pathways aligned with your interests, working style, and existing skills. Suggestions are starting points for exploration—never fixed predictions.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Assessment Form */}
        <form onSubmit={runDiscovery} className="space-y-5 rounded-xl border border-white/8 bg-[#13151B] p-6 lg:col-span-5">
          <h2 className="font-display text-base font-semibold text-white">Interactive Discovery Assessment</h2>

          {error && (
            <div className="rounded-lg border border-[#FF4D6D]/40 bg-[#FF4D6D]/10 px-3.5 py-2.5 text-xs text-[#FFB3C1]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#C7CAD3]">Areas that spark your interest</label>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {interestChoices.map((item) => {
                const active = interests.includes(item);
                return (
                  <button
                    type="button"
                    key={item}
                    onClick={() => toggleInterest(item)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#FF7A33] bg-[#FF7A33]/15 text-white'
                        : 'border-white/10 bg-[#0B0C10] text-[#9CA3AF] hover:border-white/25'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#C7CAD3]">Preferred Working Style</label>
              <select
                value={workStyle}
                onChange={(e) => setWorkStyle(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2 text-xs text-white"
              >
                <option>Collaborative &amp; Structured</option>
                <option>Independent Deep Focus</option>
                <option>Fast-paced Prototyping</option>
                <option>Research &amp; Analytical</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#C7CAD3]">Learning Preference</label>
              <select
                value={learningStyle}
                onChange={(e) => setLearningStyle(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2 text-xs text-white"
              >
                <option>Hands-on Projects</option>
                <option>Official Docs &amp; Reading</option>
                <option>Video Walkthroughs</option>
                <option>Practice Challenges</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#C7CAD3]">
              What tasks or activities give you energy?
            </label>
            <textarea
              rows={3}
              value={enjoyedActivities}
              onChange={(e) => setEnjoyedActivities(e.target.value)}
              placeholder="e.g. Organizing messy data, sketching UI flows, debugging logic puzzles..."
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white focus:border-[#FF7A33] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#C7CAD3]">
              What industries or problems do you want to explore?
            </label>
            <input
              type="text"
              value={curiosityAreas}
              onChange={(e) => setCuriosityAreas(e.target.value)}
              placeholder="e.g. EdTech, climate data, developer tools"
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white focus:border-[#FF7A33] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#FF4D6D] to-[#FF7A33] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{loading ? 'Analyzing Your Profile…' : 'Generate Pathway Suggestions'}</span>
          </button>
        </form>

        {/* Results Panel */}
        <div className="space-y-4 lg:col-span-7">
          {!report ? (
            <div className="rounded-xl border border-dashed border-white/12 bg-[#13151B]/50 p-10 text-center">
              <Compass className="mx-auto h-8 w-8 text-[#FF7A33]" />
              <h3 className="mt-3 font-display text-base font-semibold text-white">No Discovery Report Yet</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
                Complete the assessment on the left to receive tailored pathway suggestions, required skills, and beginner-friendly starting points.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/10 bg-[#13151B] p-5">
                <p className="text-xs font-medium text-[#10B981]">Personalized Discovery Summary</p>
                <p className="mt-2 text-sm leading-relaxed text-[#E5E7EB]">{report.summary}</p>
                <p className="mt-2 text-xs text-[#8E95A3]">{report.disclaimer}</p>
              </div>

              {report.pathways?.map((p) => (
                <div key={p.title} className="rounded-xl border border-white/8 bg-[#13151B] p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-white">{p.title}</h3>
                      <p className="mt-1 text-xs text-[#FFB703]">Why this fits your stated interests</p>
                    </div>
                    <button
                      onClick={() => adoptPathwayRoadmap(p.title)}
                      disabled={creatingGoal === p.title}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#181B23] border border-white/12 px-3.5 py-2 text-xs font-medium text-white hover:border-[#FF7A33] cursor-pointer disabled:opacity-50"
                    >
                      {creatingGoal === p.title ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5 text-[#FF7A33]" />
                      )}
                      <span>Build Roadmap</span>
                    </button>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-[#C7CAD3]">{p.fitReason}</p>

                  <div className="mt-4 grid grid-cols-1 gap-4 border-t border-white/8 pt-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium text-white">Core Skills Needed</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
                        {p.requiredSkills.join(' · ')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-white">Beginner Starting Point</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">{p.beginnerStartingPoint}</p>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-white/8 pt-3">
                    <p className="text-xs font-medium text-white">Suggested Exploration Steps</p>
                    <div className="mt-2 space-y-1">
                      {p.explorationIdeas.map((idea) => (
                        <div key={idea} className="flex items-center gap-2 text-xs text-[#C7CAD3]">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                          <span>{idea}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Canonical Career Paths Explorer */}
          <div className="rounded-xl border border-white/8 bg-[#13151B] p-6">
            <h2 className="font-display text-base font-semibold text-white">Explore Core Career Pathways</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {workspace?.catalog.careerPaths.map((cp) => (
                <div key={cp.id} className="flex flex-col justify-between rounded-lg border border-white/8 bg-[#0B0C10] p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white">{cp.title}</h3>
                      <span className="font-mono text-[11px] text-[#8E95A3] tabular-nums">~{cp.avgTimelineWeeks}w</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">{cp.summary}</p>
                    <p className="mt-2 text-[11px] text-[#6B7280]">{cp.requiredSkills.slice(0, 4).join(' · ')}</p>
                  </div>
                  <button
                    onClick={() => adoptPathwayRoadmap(cp.title)}
                    disabled={creatingGoal === cp.title}
                    className="mt-4 w-full rounded-md border border-white/10 bg-[#13151B] py-1.5 text-xs font-medium text-white hover:border-[#FF7A33]/60 cursor-pointer"
                  >
                    {creatingGoal === cp.title ? 'Generating…' : 'Generate Roadmap'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
