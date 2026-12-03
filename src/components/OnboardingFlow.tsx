import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './ui/BrandLogo';
import { DiscoveryReport, WorkspaceData } from '../types/careeros';

const STAGES = ['High School Student', 'Undergraduate / College', 'Recent Graduate', 'Self-Taught / Career Switcher', 'Early Professional'];
const SKILL_OPTIONS = ['HTML & CSS', 'JavaScript', 'TypeScript', 'React', 'Python', 'SQL', 'PostgreSQL', 'Node.js', 'Figma', 'Git & GitHub', 'Docker', 'Data Visualization', 'Linux'];
const INTEREST_OPTIONS = ['Building Web Apps', 'AI & Machine Learning', 'Data & Analytics', 'Product & UI/UX Design', 'Cybersecurity', 'Cloud & DevOps', 'Open Source', 'Mobile Apps'];
const GOAL_OPTIONS = ['Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'AI/ML Engineer', 'Data Analyst', 'Cybersecurity Analyst', 'UI/UX Designer', 'Cloud Engineer'];
const WORK_STYLES = ['Collaborative & Structured', 'Independent Deep Focus', 'Fast-paced Prototyping', 'Research & Analytical'];
const LEARNING_STYLES = ['Hands-on Projects', 'Official Docs & Reading', 'Video Walkthroughs', 'Practice Challenges'];

export function OnboardingFlow() {
  const { user, apiFetch, setWorkspace, logout } = useAuth();
  const [step, setStep] = useState(1);

  const [fullName, setFullName] = useState(user?.displayName || '');
  const [educationalStage, setEducationalStage] = useState('Undergraduate / College');
  const [currentSkills, setCurrentSkills] = useState<string[]>(['Git & GitHub']);
  const [customSkill, setCustomSkill] = useState('');
  const [interests, setInterests] = useState<string[]>(['Building Web Apps']);
  const [targetGoal, setTargetGoal] = useState('Full Stack Developer');
  const [customGoal, setCustomGoal] = useState('');
  const [weeklyStudyHours, setWeeklyStudyHours] = useState(10);
  const [preferredStudyTime, setPreferredStudyTime] = useState('Evening');
  const [learningStyle, setLearningStyle] = useState('Hands-on Projects');
  const [workStyle, setWorkStyle] = useState('Collaborative & Structured');
  const [experienceLevel, setExperienceLevel] = useState('Beginner');
  const [enjoyedActivities, setEnjoyedActivities] = useState('');
  const [curiosityAreas, setCuriosityAreas] = useState('');

  const [discoveryLoading, setDiscoveryLoading] = useState(false);
  const [discoveryReport, setDiscoveryReport] = useState<DiscoveryReport | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleItem = (list: string[], setList: (v: string[]) => void, value: string) => {
    setList(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const addCustomSkill = () => {
    const clean = customSkill.trim();
    if (clean && !currentSkills.includes(clean)) {
      setCurrentSkills([...currentSkills, clean]);
    }
    setCustomSkill('');
  };

  const runQuickDiscovery = async () => {
    setDiscoveryLoading(true);
    setError(null);
    try {
      const report = await apiFetch<DiscoveryReport>('/api/ai/discover', {
        method: 'POST',
        body: JSON.stringify({
          educationalStage,
          interests,
          currentSkills,
          workStyle,
          learningStyle,
          enjoyedActivities,
          curiosityAreas,
        }),
      });
      setDiscoveryReport(report);
    } catch (err: any) {
      setError(err.message || 'Discovery check failed. You can still continue to generate your roadmap.');
    } finally {
      setDiscoveryLoading(false);
    }
  };

  const finishOnboarding = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const finalGoal = customGoal.trim() || targetGoal;
      const updatedWorkspace = await apiFetch<WorkspaceData>('/api/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim() || user?.displayName || 'Student',
          educationalStage,
          currentSkills,
          interests,
          targetGoal: finalGoal,
          weeklyStudyHours,
          preferredStudyTime,
          learningStyle,
          workStyle,
          experienceLevel,
          discoveryReport,
        }),
      });
      setWorkspace(updatedWorkspace);
    } catch (err: any) {
      setError(err.message || 'Failed to save onboarding setup.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0C10] px-6 py-8 text-[#F4F4F6]">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between border-b border-white/8 pb-5">
          <BrandLogo />
          <div className="flex items-center gap-4">
            <span className="font-mono text-xs text-[#9CA3AF] tabular-nums">Step {step} of 8</span>
            <button
              onClick={logout}
              className="text-xs text-[#8E95A3] hover:text-white transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
          <div
            className="h-full bg-gradient-to-r from-[#FF4D6D] via-[#FF7A33] to-[#FFB703] transition-all duration-300"
            style={{ width: `${(step / 8) * 100}%` }}
          />
        </div>

        <div className="mt-8 rounded-xl border border-white/10 bg-[#13151B] p-7">
          {error && (
            <div className="mb-5 rounded-lg border border-[#FF4D6D]/40 bg-[#FF4D6D]/10 px-4 py-3 text-xs text-[#FFB3C1]">
              {error}
            </div>
          )}

          {step === 1 && (
            <div>
              <h1 className="font-display text-2xl font-bold text-white">1. Confirm Your Profile</h1>
              <p className="mt-2 text-sm text-[#9CA3AF]">
                Your account ({user?.email}) is connected. What should CareerOS call you?
              </p>
              <label className="mt-6 block text-xs font-medium text-[#C7CAD3]">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Alex Rivera"
                className="mt-2 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-4 py-2.5 text-sm text-white focus:border-[#FF7A33] focus:outline-none"
              />
            </div>
          )}

          {step === 2 && (
            <div>
              <h1 className="font-display text-2xl font-bold text-white">2. Educational Stage &amp; Experience</h1>
              <p className="mt-2 text-sm text-[#9CA3AF]">
                We calibrate roadmaps, opportunity eligibility, and language to your current stage.
              </p>
              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {STAGES.map((s) => (
                  <button
                    key={s}
                    onClick={() => setEducationalStage(s)}
                    className={`rounded-lg border px-4 py-3 text-left text-sm transition-colors cursor-pointer ${
                      educationalStage === s
                        ? 'border-[#FF7A33] bg-[#181B23] text-white'
                        : 'border-white/10 bg-[#0B0C10] text-[#9CA3AF] hover:border-white/25'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <label className="mt-6 block text-xs font-medium text-[#C7CAD3]">Current Technical Experience</label>
              <div className="mt-2 flex gap-2">
                {['Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setExperienceLevel(lvl)}
                    className={`flex-1 rounded-lg border py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      experienceLevel === lvl
                        ? 'border-[#FF7A33] bg-[#181B23] text-white'
                        : 'border-white/10 bg-[#0B0C10] text-[#9CA3AF]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h1 className="font-display text-2xl font-bold text-white">3. Current Skills</h1>
              <p className="mt-2 text-sm text-[#9CA3AF]">
                Select any skills you already have some familiarity with, or add your own.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {SKILL_OPTIONS.map((sk) => {
                  const selected = currentSkills.includes(sk);
                  return (
                    <button
                      key={sk}
                      onClick={() => toggleItem(currentSkills, setCurrentSkills, sk)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#FF7A33] bg-[#FF7A33]/15 text-white'
                          : 'border-white/10 bg-[#0B0C10] text-[#9CA3AF] hover:border-white/25'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3 text-[#FF7A33]" />}
                      <span>{sk}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 flex gap-2">
                <input
                  type="text"
                  value={customSkill}
                  onChange={(e) => setCustomSkill(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addCustomSkill()}
                  placeholder="Add another skill (e.g. C++, Blender)"
                  className="flex-1 rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white focus:border-[#FF7A33] focus:outline-none"
                />
                <button
                  onClick={addCustomSkill}
                  className="rounded-lg border border-white/12 bg-[#181B23] px-4 py-2 text-xs font-medium text-white hover:border-white/25 cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h1 className="font-display text-2xl font-bold text-white">4. Select Your Interests</h1>
              <p className="mt-2 text-sm text-[#9CA3AF]">
                Pick areas that genuinely spark your curiosity right now.
              </p>
              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {INTEREST_OPTIONS.map((item) => {
                  const selected = interests.includes(item);
                  return (
                    <button
                      key={item}
                      onClick={() => toggleItem(interests, setInterests, item)}
                      className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left text-sm transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#FF7A33] bg-[#181B23] text-white'
                          : 'border-white/10 bg-[#0B0C10] text-[#9CA3AF] hover:border-white/25'
                      }`}
                    >
                      <span>{item}</span>
                      {selected && <Check className="h-4 w-4 text-[#FF7A33]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 5 && (
            <div>
              <h1 className="font-display text-2xl font-bold text-white">5. Choose a Career Goal</h1>
              <p className="mt-2 text-sm text-[#9CA3AF]">
                Pick a target direction—or enter a custom goal. You can always adjust this later.
              </p>
              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {GOAL_OPTIONS.map((goal) => (
                  <button
                    key={goal}
                    onClick={() => {
                      setTargetGoal(goal);
                      setCustomGoal('');
                    }}
                    className={`rounded-lg border px-4 py-3 text-left text-sm transition-colors cursor-pointer ${
                      targetGoal === goal && !customGoal
                        ? 'border-[#FF7A33] bg-[#181B23] text-white'
                        : 'border-white/10 bg-[#0B0C10] text-[#9CA3AF] hover:border-white/25'
                    }`}
                  >
                    {goal}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={customGoal}
                onChange={(e) => setCustomGoal(e.target.value)}
                placeholder="Or enter a custom goal (e.g. Game Developer, Product Engineer)"
                className="mt-4 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-4 py-2.5 text-sm text-white focus:border-[#FF7A33] focus:outline-none"
              />
            </div>
          )}

          {step === 6 && (
            <div>
              <h1 className="font-display text-2xl font-bold text-white">6. Study Time &amp; Working Style</h1>
              <p className="mt-2 text-sm text-[#9CA3AF]">
                Be realistic—consistent 6 hours/week beats burning out at 30 hours.
              </p>

              <div className="mt-6">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#C7CAD3]">Available Weekly Study Time</span>
                  <span className="font-mono font-semibold text-[#FFB703] tabular-nums">{weeklyStudyHours} hrs / week</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={40}
                  value={weeklyStudyHours}
                  onChange={(e) => setWeeklyStudyHours(Number(e.target.value))}
                  className="mt-3 w-full accent-[#FF7A33]"
                />
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#C7CAD3]">Preferred Study Window</label>
                  <select
                    value={preferredStudyTime}
                    onChange={(e) => setPreferredStudyTime(e.target.value)}
                    className="mt-2 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2.5 text-sm text-white"
                  >
                    <option>Morning</option>
                    <option>Afternoon</option>
                    <option>Evening</option>
                    <option>Late Night</option>
                    <option>Weekends</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#C7CAD3]">Preferred Learning Style</label>
                  <select
                    value={learningStyle}
                    onChange={(e) => setLearningStyle(e.target.value)}
                    className="mt-2 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2.5 text-sm text-white"
                  >
                    {LEARNING_STYLES.map((ls) => (
                      <option key={ls}>{ls}</option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="mt-5 block text-xs font-medium text-[#C7CAD3]">Preferred Working Style</label>
              <select
                value={workStyle}
                onChange={(e) => setWorkStyle(e.target.value)}
                className="mt-2 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2.5 text-sm text-white"
              >
                {WORK_STYLES.map((ws) => (
                  <option key={ws}>{ws}</option>
                ))}
              </select>
            </div>
          )}

          {step === 7 && (
            <div>
              <h1 className="font-display text-2xl font-bold text-white">7. Short Discovery Assessment</h1>
              <p className="mt-2 text-sm text-[#9CA3AF]">
                Share what kind of problems excite you so our AI Discovery Engine can validate and suggest pathways.
              </p>

              <label className="mt-5 block text-xs font-medium text-[#C7CAD3]">
                What activities or problems do you enjoy losing track of time doing?
              </label>
              <textarea
                rows={3}
                value={enjoyedActivities}
                onChange={(e) => setEnjoyedActivities(e.target.value)}
                placeholder="e.g. Designing clean layouts, automating repetitive tasks, analyzing sports stats..."
                className="mt-2 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2.5 text-sm text-white focus:border-[#FF7A33] focus:outline-none"
              />

              <label className="mt-4 block text-xs font-medium text-[#C7CAD3]">
                What tech or career topics are you most curious to explore next?
              </label>
              <input
                type="text"
                value={curiosityAreas}
                onChange={(e) => setCuriosityAreas(e.target.value)}
                placeholder="e.g. AI agents, cloud deployments, fintech products"
                className="mt-2 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2.5 text-sm text-white focus:border-[#FF7A33] focus:outline-none"
              />

              <div className="mt-5">
                <button
                  onClick={runQuickDiscovery}
                  disabled={discoveryLoading}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#FF7A33]/50 bg-[#FF7A33]/10 px-4 py-2 text-xs font-semibold text-[#FFB703] hover:bg-[#FF7A33]/20 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {discoveryLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  <span>{discoveryLoading ? 'Analyzing responses…' : 'Run AI Career Fit Check'}</span>
                </button>
              </div>

              {discoveryReport && (
                <div className="mt-5 rounded-lg border border-white/10 bg-[#0B0C10] p-4">
                  <p className="text-xs font-medium text-[#10B981]">AI Discovery Suggestions</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#C7CAD3]">{discoveryReport.summary}</p>
                  <div className="mt-3 space-y-2">
                    {discoveryReport.pathways?.map((p) => (
                      <div
                        key={p.title}
                        className="flex items-center justify-between rounded border border-white/8 bg-[#13151B] px-3 py-2"
                      >
                        <div>
                          <p className="text-xs font-semibold text-white">{p.title}</p>
                          <p className="text-[11px] text-[#9CA3AF]">{p.beginnerStartingPoint}</p>
                        </div>
                        <button
                          onClick={() => {
                            setTargetGoal(p.title);
                            setCustomGoal('');
                          }}
                          className="text-[11px] font-medium text-[#FFB703] hover:underline cursor-pointer shrink-0 ml-3"
                        >
                          Use Goal
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 8 && (
            <div>
              <h1 className="font-display text-2xl font-bold text-white">8. Ready to Generate Your Initial Roadmap</h1>
              <p className="mt-2 text-sm text-[#9CA3AF]">
                Review your CareerOS system parameters before we build your personalized starting plan.
              </p>

              <div className="mt-6 space-y-3 rounded-lg border border-white/8 bg-[#0B0C10] p-5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#8E95A3]">Name &amp; Stage</span>
                  <span className="font-medium text-white">{fullName || 'Student'} · {educationalStage}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8E95A3]">Target Career Goal</span>
                  <span className="font-medium text-[#FFB703]">{customGoal.trim() || targetGoal}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8E95A3]">Experience &amp; Cadence</span>
                  <span className="font-mono text-xs text-white tabular-nums">{experienceLevel} · {weeklyStudyHours} hrs/week</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#8E95A3] shrink-0">Starting Skills</span>
                  <span className="text-right text-xs text-[#C7CAD3]">{currentSkills.join(', ') || 'Starting fresh'}</span>
                </div>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 flex items-center justify-between border-t border-white/8 pt-5">
            <button
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1 || submitting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-[#C7CAD3] hover:border-white/25 disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>

            {step < 8 ? (
              <button
                onClick={() => setStep((s) => Math.min(8, s + 1))}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#FF4D6D] to-[#FF7A33] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                onClick={finishOnboarding}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#FF4D6D] via-[#FF7A33] to-[#FFB703] px-6 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{submitting ? 'Generating Personalized Roadmap…' : 'Launch CareerOS Workspace'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
