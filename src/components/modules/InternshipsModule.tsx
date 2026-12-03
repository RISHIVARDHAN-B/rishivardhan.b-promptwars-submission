import React, { useState } from 'react';
import { Briefcase, CheckCircle2, Circle, ExternalLink, Loader2, MessageSquare, Plus, Send, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { safeExternalUrl } from '../../lib/utils';

const CHECKLIST_ITEMS = [
  'Updated resume with 2+ real project summaries and GitHub links',
  'Prepared a concise 60-second self-introduction',
  'Practiced explaining one project’s architecture & trade-offs clearly',
  'Reviewed core fundamentals for your target role',
  'Prepared 3 thoughtful questions to ask the interviewer',
];

export function InternshipsModule() {
  const { workspace, apiFetch, refreshWorkspace } = useAuth();
  const [companyName, setCompanyName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [opportunityType, setOpportunityType] = useState('Internship');
  const [externalUrl, setExternalUrl] = useState('');
  const [nextStepDate, setNextStepDate] = useState('');
  const [addingApp, setAddingApp] = useState(false);

  // Interview Coach State
  const [interviewType, setInterviewType] = useState<'technical' | 'hr' | 'communication'>('technical');
  const [history, setHistory] = useState<Array<{ role: 'interviewer' | 'candidate'; text: string; feedback?: string; improved?: string }>>([]);
  const [answerInput, setAnswerInput] = useState('');
  const [interviewLoading, setInterviewLoading] = useState(false);

  // Local checklist state synced via UI
  const [checkedPrep, setCheckedPrep] = useState<string[]>([]);

  if (!workspace) return null;

  const isYoungerStudent =
    workspace.profile.educationalStage?.toLowerCase().includes('high school') ?? false;

  const addApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !roleTitle.trim()) return;
    setAddingApp(true);
    try {
      await apiFetch('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          companyName: companyName.trim(),
          roleTitle: roleTitle.trim(),
          opportunityType,
          status: 'Applied',
          externalUrl,
          nextStepDate: nextStepDate || null,
        }),
      });
      setCompanyName('');
      setRoleTitle('');
      setExternalUrl('');
      setNextStepDate('');
      await refreshWorkspace();
    } finally {
      setAddingApp(false);
    }
  };

  const updateAppStatus = async (id: string, status: string) => {
    await apiFetch(`/api/applications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await refreshWorkspace();
  };

  const deleteApp = async (id: string) => {
    await apiFetch(`/api/applications/${id}`, { method: 'DELETE' });
    await refreshWorkspace();
  };

  const startMockInterview = async () => {
    setInterviewLoading(true);
    try {
      const res = await apiFetch<{ feedback: string; improvedAnswerExample: string; nextQuestion: string }>(
        '/api/ai/interview',
        {
          method: 'POST',
          body: JSON.stringify({ interviewType, history: [] }),
        }
      );
      setHistory([{ role: 'interviewer', text: res.nextQuestion }]);
    } finally {
      setInterviewLoading(false);
    }
  };

  const submitInterviewAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerInput.trim()) return;
    const answer = answerInput.trim();
    setAnswerInput('');
    setInterviewLoading(true);
    const updatedHistory = [...history, { role: 'candidate' as const, text: answer }];
    setHistory(updatedHistory);
    try {
      const res = await apiFetch<{ feedback: string; improvedAnswerExample: string; nextQuestion: string }>(
        '/api/ai/interview',
        {
          method: 'POST',
          body: JSON.stringify({
            interviewType,
            history: updatedHistory.map((h) => ({ role: h.role, text: h.text })),
            latestAnswer: answer,
          }),
        }
      );
      setHistory([
        ...updatedHistory,
        {
          role: 'interviewer',
          text: res.nextQuestion,
          feedback: res.feedback,
          improved: res.improvedAnswerExample,
        },
      ]);
      await refreshWorkspace();
    } finally {
      setInterviewLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#FF7A33]">Module 07 · Internships &amp; Job Preparation</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white">Mock Interviews &amp; Application Pipeline</h1>
        <p className="mt-1 text-sm text-[#9CA3AF]">
          Rehearse technical and behavioral interviews with real-time AI coaching and track applications. CareerOS clearly distinguishes verified student portals from user-logged external listings.
        </p>
      </div>

      {isYoungerStudent && (
        <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-4 text-xs leading-relaxed text-[#D1FAE5]">
          Educational Focus Mode: Since your profile stage is High School, focus primarily on open-source learning programs, hackathons, communication practice, and age-appropriate student fellowships rather than full-time job applications.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: AI Mock Interviewer */}
        <div className="space-y-5 rounded-xl border border-white/10 bg-[#13151B] p-6 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
            <div className="flex items-center gap-2.5">
              <MessageSquare className="h-4 w-4 text-[#FF7A33]" />
              <div>
                <h2 className="font-display text-base font-semibold text-white">AI Mock Interview Studio</h2>
                <p className="text-xs text-[#8E95A3]">Simulated practice for {workspace.profile.targetGoal || 'your goal'}</p>
              </div>
            </div>
            <div className="flex rounded-lg border border-white/10 bg-[#0B0C10] p-1">
              {(['technical', 'hr', 'communication'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setInterviewType(t)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize cursor-pointer ${
                    interviewType === t ? 'bg-[#181B23] text-white' : 'text-[#8E95A3] hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {history.length === 0 ? (
            <div className="rounded-lg border border-dashed border-white/12 bg-[#0B0C10] p-8 text-center">
              <Briefcase className="mx-auto h-7 w-7 text-[#FFB703]" />
              <p className="mt-3 text-sm font-medium text-white">Ready for a simulated {interviewType.toUpperCase()} round</p>
              <p className="mt-1 text-xs text-[#9CA3AF]">
                You will receive one question at a time, constructive feedback on clarity and depth, and an improved answer phrasing.
              </p>
              <button
                onClick={startMockInterview}
                disabled={interviewLoading}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#FF4D6D] to-[#FF7A33] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
              >
                {interviewLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Start Practice Session</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="max-h-[380px] space-y-3 overflow-y-auto pr-1">
                {history.map((turn, idx) => (
                  <div key={idx} className="space-y-2">
                    {turn.feedback && (
                      <div className="rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 p-3 text-xs text-[#D1FAE5]">
                        <p className="font-semibold text-[#10B981]">Coach Feedback</p>
                        <p className="mt-1 leading-relaxed">{turn.feedback}</p>
                        {turn.improved && (
                          <p className="mt-2 border-t border-[#10B981]/20 pt-2 text-[#A7F3D0]">
                            <span className="font-semibold">Stronger Phrasing:</span> {turn.improved}
                          </p>
                        )}
                      </div>
                    )}
                    <div
                      className={`rounded-lg border p-3.5 text-sm leading-relaxed ${
                        turn.role === 'interviewer'
                          ? 'border-white/10 bg-[#0B0C10] text-white'
                          : 'ml-6 border-[#FF7A33]/30 bg-[#FF7A33]/10 text-[#F4F4F6]'
                      }`}
                    >
                      <p className="mb-1 text-[11px] font-medium text-[#9CA3AF]">
                        {turn.role === 'interviewer' ? 'Interviewer' : 'Your Answer'}
                      </p>
                      <p>{turn.text}</p>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={submitInterviewAnswer} className="flex gap-2 border-t border-white/8 pt-3">
                <input
                  type="text"
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value)}
                  placeholder="Type your response..."
                  className="flex-1 rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white focus:border-[#FF7A33] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={interviewLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF7A33] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  {interviewLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  <span>Send</span>
                </button>
              </form>
            </div>
          )}

          {/* Prep Checklist */}
          <div className="border-t border-white/8 pt-4">
            <h3 className="font-display text-sm font-semibold text-white">Interview Readiness Checklist</h3>
            <div className="mt-3 space-y-2">
              {CHECKLIST_ITEMS.map((item) => {
                const done = checkedPrep.includes(item);
                return (
                  <button
                    key={item}
                    onClick={() =>
                      setCheckedPrep((prev) => (done ? prev.filter((x) => x !== item) : [...prev, item]))
                    }
                    className="flex w-full items-center gap-2.5 text-left text-xs text-[#C7CAD3] hover:text-white cursor-pointer"
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-white/25" />
                    )}
                    <span className={done ? 'line-through text-[#6B7280]' : ''}>{item}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Application Tracker */}
        <div className="space-y-5 rounded-xl border border-white/10 bg-[#13151B] p-6 lg:col-span-6">
          <div>
            <h2 className="font-display text-base font-semibold text-white">Application Tracker</h2>
            <p className="text-xs text-[#8E95A3]">
              Log internships, fellowships, or external opportunities you are applying to.
            </p>
          </div>

          <form onSubmit={addApplication} className="space-y-3 rounded-lg border border-white/8 bg-[#0B0C10] p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Company / Organization"
                className="rounded-lg border border-white/10 bg-[#13151B] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="Role / Program Title"
                className="rounded-lg border border-white/10 bg-[#13151B] px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={opportunityType}
                onChange={(e) => setOpportunityType(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#13151B] px-3 py-2 text-xs text-white"
              >
                <option>Internship</option>
                <option>Entry-Level Role</option>
                <option>Fellowship</option>
                <option>Open Source</option>
              </select>
              <input
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="External listing URL"
                className="rounded-lg border border-white/10 bg-[#13151B] px-3 py-2 text-xs text-white"
              />
              <input
                type="date"
                value={nextStepDate}
                onChange={(e) => setNextStepDate(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#13151B] px-3 py-2 font-mono text-xs text-white"
                title="Next step / deadline"
              />
            </div>
            <button
              type="submit"
              disabled={addingApp}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#181B23] px-4 py-2 text-xs font-medium text-white hover:border-[#FF7A33] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{addingApp ? 'Saving…' : 'Add to Tracker'}</span>
            </button>
          </form>

          <div className="space-y-2.5">
            {workspace.applications.length === 0 ? (
              <p className="rounded-lg border border-dashed border-white/10 p-6 text-center text-xs text-[#8E95A3]">
                No tracked applications yet. Add one above or bookmark from Module 05 Opportunities.
              </p>
            ) : (
              workspace.applications.map((app) => {
                const href = safeExternalUrl(app.externalUrl);
                return (
                  <div key={app.id} className="rounded-lg border border-white/8 bg-[#0B0C10] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {app.roleTitle} · {app.companyName}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#8E95A3]">
                          <span>{app.opportunityType}</span>
                          <span aria-hidden="true">·</span>
                          {app.isExternalUnverified ? (
                            <span className="inline-flex items-center gap-1 text-[#FFB703]">
                              <ShieldAlert className="h-3 w-3" />
                              External user-added listing
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#10B981]">
                              <ShieldCheck className="h-3 w-3" />
                              Verified source
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={app.status}
                          onChange={(e) => updateAppStatus(app.id, e.target.value)}
                          className="rounded border border-white/10 bg-[#13151B] px-2 py-1 text-xs text-white"
                        >
                          <option>Saved</option>
                          <option>Preparing</option>
                          <option>Applied</option>
                          <option>Interviewing</option>
                          <option>Completed</option>
                        </select>
                        {href && (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 text-[#8E95A3] hover:text-white"
                            title="Open link"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          onClick={() => deleteApp(app.id)}
                          className="p-1 text-[#8E95A3] hover:text-[#FF4D6D] cursor-pointer"
                          title="Delete application"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
