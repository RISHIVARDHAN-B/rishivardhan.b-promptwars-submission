import React, { useEffect, useState } from 'react';
import { Download, FileUp, Loader2, Save, Sparkles, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { MarkdownBlock } from '../ui/MarkdownBlock';

export function IdentityModule() {
  const { workspace, apiFetch, refreshWorkspace } = useAuth();
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [eduSchool, setEduSchool] = useState('');
  const [eduDegree, setEduDegree] = useState('');
  const [eduYear, setEduYear] = useState('');
  const [expRole, setExpRole] = useState('');
  const [expOrg, setExpOrg] = useState('');
  const [expPeriod, setExpPeriod] = useState('');
  const [expBullets, setExpBullets] = useState('');
  const [linkedinTips, setLinkedinTips] = useState('');
  const [githubTips, setGithubTips] = useState('');

  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiFeedback, setAiFeedback] = useState('');
  const [introDraft, setIntroDraft] = useState('');
  const [parsingPdf, setParsingPdf] = useState(false);

  useEffect(() => {
    if (!workspace) return;
    const r = workspace.resume;
    setHeadline(r?.headline || workspace.profile.headline || '');
    setBio(r?.bio || workspace.profile.bio || '');
    setSkillsText((r?.skillsList?.length ? r.skillsList : workspace.skills.map((s) => s.name)).join(', '));
    const ed = r?.education?.[0];
    if (ed) {
      setEduSchool(ed.school || '');
      setEduDegree(ed.degree || '');
      setEduYear(ed.year || '');
    }
    const ex = r?.experience?.[0];
    if (ex) {
      setExpRole(ex.role || '');
      setExpOrg(ex.org || '');
      setExpPeriod(ex.period || '');
      setExpBullets((ex.bullets || []).join('\n'));
    }
    setLinkedinTips(r?.linkedinTips || 'Use a specific target role headline, pin 2–3 real projects, and keep your About summary grounded in what you have built.');
    setGithubTips(r?.githubTips || 'Add clear READMEs with architecture notes, setup commands, and live screenshots on your pinned repositories.');
    setAiFeedback(r?.aiFeedback || '');
  }, [workspace]);

  if (!workspace) return null;

  const saveResume = async () => {
    setSaving(true);
    setSavedBanner(false);
    try {
      await apiFetch('/api/resume', {
        method: 'PUT',
        body: JSON.stringify({
          title: `${workspace.profile.fullName} — Resume`,
          headline,
          bio,
          skillsList: skillsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          education: eduSchool ? [{ school: eduSchool, degree: eduDegree, year: eduYear, details: '' }] : [],
          experience: expRole
            ? [
                {
                  role: expRole,
                  org: expOrg,
                  period: expPeriod,
                  bullets: expBullets
                    .split('\n')
                    .map((b) => b.trim())
                    .filter(Boolean),
                },
              ]
            : [],
          projectHighlights: workspace.projects.slice(0, 3).map((p) => ({
            name: p.title,
            stack: p.techStack.join(', '),
            summary: p.summary,
            link: p.liveUrl || p.githubUrl || '',
          })),
          linkedinTips,
          githubTips,
        }),
      });
      await refreshWorkspace();
      setSavedBanner(true);
    } finally {
      setSaving(false);
    }
  };

  const runAiReview = async (mode: 'resume' | 'interview_intro') => {
    setAiLoading(true);
    try {
      const payload = [
        `Name: ${workspace.profile.fullName}`,
        `Headline: ${headline}`,
        `Bio: ${bio}`,
        `Skills: ${skillsText}`,
        `Education: ${eduDegree} at ${eduSchool} (${eduYear})`,
        `Experience: ${expRole} at ${expOrg} (${expPeriod}) — ${expBullets}`,
        `Projects: ${workspace.projects.map((p) => `${p.title}: ${p.summary}`).join(' | ')}`,
      ].join('\n');

      const res = await apiFetch<{ feedback: string }>('/api/ai/resume-review', {
        method: 'POST',
        body: JSON.stringify({ type: mode, content: payload }),
      });
      if (mode === 'interview_intro') {
        setIntroDraft(res.feedback);
      } else {
        setAiFeedback(res.feedback);
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsingPdf(true);
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Pdf = btoa(binary);
      const parsed = await apiFetch<any>('/api/ai/resume-parse-pdf', {
        method: 'POST',
        body: JSON.stringify({ base64Pdf }),
      });
      if (parsed.headline) setHeadline(parsed.headline);
      if (parsed.bio) setBio(parsed.bio);
      if (Array.isArray(parsed.skillsList) && parsed.skillsList.length) {
        setSkillsText(parsed.skillsList.join(', '));
      }
      if (parsed.education?.[0]) {
        setEduSchool(parsed.education[0].school || '');
        setEduDegree(parsed.education[0].degree || '');
        setEduYear(parsed.education[0].year || '');
      }
      if (parsed.experience?.[0]) {
        setExpRole(parsed.experience[0].role || '');
        setExpOrg(parsed.experience[0].org || '');
        setExpPeriod(parsed.experience[0].period || '');
        setExpBullets((parsed.experience[0].bullets || []).join('\n'));
      }
    } finally {
      setParsingPdf(false);
    }
  };

  const exportResumeMarkdown = () => {
    const md = [
      `# ${workspace.profile.fullName}`,
      `${headline}`,
      `Email: ${workspace.profile.email}`,
      '',
      '## Summary',
      bio,
      '',
      '## Skills',
      skillsText,
      '',
      eduSchool ? `## Education\n**${eduDegree}** — ${eduSchool} (${eduYear})\n` : '',
      expRole ? `## Experience\n**${expRole}** — ${expOrg} (${expPeriod})\n${expBullets}\n` : '',
      workspace.projects.length
        ? `## Projects\n${workspace.projects
            .slice(0, 4)
            .map((p) => `- **${p.title}** (${p.techStack.join(', ')}): ${p.summary}`)
            .join('\n')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workspace.profile.fullName.toLowerCase().replace(/\s+/g, '_')}_resume.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#FF4D6D]">Module 06 · Professional Identity</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white">Resume, Portfolio &amp; Brand Positioning</h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Build your resume from real skills and projects. CareerOS never invents fake credentials, experience, or certifications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#13151B] px-3.5 py-2 text-xs font-medium text-white hover:border-[#FF7A33] cursor-pointer">
            {parsingPdf ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5 text-[#FFB703]" />}
            <span>{parsingPdf ? 'Extracting PDF…' : 'Import Resume PDF'}</span>
            <input type="file" accept="application/pdf" onChange={handlePdfUpload} className="hidden" />
          </label>

          <button
            onClick={exportResumeMarkdown}
            className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#13151B] px-3.5 py-2 text-xs font-medium text-white hover:border-white/25 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Resume</span>
          </button>

          <button
            onClick={saveResume}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#FF4D6D] to-[#FF7A33] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>{saving ? 'Saving…' : 'Save Resume'}</span>
          </button>
        </div>
      </div>

      {savedBanner && (
        <div className="rounded-lg border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-2.5 text-xs text-[#10B981]">
          Resume &amp; professional identity saved to your database.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Structured Editor */}
        <div className="space-y-5 rounded-xl border border-white/10 bg-[#13151B] p-6 lg:col-span-7">
          <div>
            <label className="block text-xs font-medium text-[#C7CAD3]">Professional Headline</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. CS Undergraduate · Building TypeScript & PostgreSQL Web Apps"
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#C7CAD3]">Professional Biography</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#C7CAD3]">Skills Showcase (comma-separated)</label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white"
            />
          </div>

          <div className="border-t border-white/8 pt-4">
            <h3 className="font-display text-sm font-semibold text-white">Education</h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={eduSchool}
                onChange={(e) => setEduSchool(e.target.value)}
                placeholder="School / University"
                className="rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={eduDegree}
                onChange={(e) => setEduDegree(e.target.value)}
                placeholder="Degree / Major"
                className="rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={eduYear}
                onChange={(e) => setEduYear(e.target.value)}
                placeholder="Graduation Year"
                className="rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2 font-mono text-xs text-white"
              />
            </div>
          </div>

          <div className="border-t border-white/8 pt-4">
            <h3 className="font-display text-sm font-semibold text-white">Experience / Volunteering / Club Leadership</h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={expRole}
                onChange={(e) => setExpRole(e.target.value)}
                placeholder="Role"
                className="rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={expOrg}
                onChange={(e) => setExpOrg(e.target.value)}
                placeholder="Organization"
                className="rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={expPeriod}
                onChange={(e) => setExpPeriod(e.target.value)}
                placeholder="Dates (e.g. Summer 2026)"
                className="rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2 text-xs text-white"
              />
            </div>
            <textarea
              rows={3}
              value={expBullets}
              onChange={(e) => setExpBullets(e.target.value)}
              placeholder="One bullet per line describing real contributions..."
              className="mt-3 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-xs text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-white/8 pt-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#C7CAD3]">LinkedIn Profile Checklist Notes</label>
              <textarea
                rows={3}
                value={linkedinTips}
                onChange={(e) => setLinkedinTips(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#C7CAD3]">GitHub Profile Checklist Notes</label>
              <textarea
                rows={3}
                value={githubTips}
                onChange={(e) => setGithubTips(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>
        </div>

        {/* Right: AI Resume Critique & Interview Intro Builder */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-xl border border-white/10 bg-[#13151B] p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-[#FF7A33]" />
                <h2 className="font-display text-base font-semibold text-white">AI Resume &amp; Intro Coach</h2>
              </div>
            </div>
            <p className="mt-1.5 text-xs text-[#9CA3AF]">
              Get honest phrasing improvements and a 60-second &ldquo;Tell me about yourself&rdquo; pitch based solely on your actual background.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => runAiReview('resume')}
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF7A33]/50 bg-[#FF7A33]/10 px-3.5 py-2 text-xs font-semibold text-[#FFB703] hover:bg-[#FF7A33]/20 cursor-pointer disabled:opacity-50"
              >
                {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>Review My Resume</span>
              </button>

              <button
                onClick={() => runAiReview('interview_intro')}
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-xs font-medium text-white hover:border-white/25 cursor-pointer disabled:opacity-50"
              >
                <span>Draft 60s Intro Pitch</span>
              </button>
            </div>

            {aiFeedback && (
              <div className="mt-4 max-h-72 overflow-y-auto rounded-lg border border-white/8 bg-[#0B0C10] p-4">
                <p className="mb-1.5 text-xs font-medium text-[#10B981]">Resume Improvement Suggestions</p>
                <MarkdownBlock content={aiFeedback} />
              </div>
            )}

            {introDraft && (
              <div className="mt-4 max-h-72 overflow-y-auto rounded-lg border border-white/8 bg-[#0B0C10] p-4">
                <p className="mb-1.5 text-xs font-medium text-[#FFB703]">Interview Introduction Draft</p>
                <MarkdownBlock content={introDraft} />
              </div>
            )}
          </div>

          {/* Live Portfolio Projects Preview */}
          <div className="rounded-xl border border-white/8 bg-[#13151B] p-6">
            <h3 className="font-display text-sm font-semibold text-white">Connected Portfolio Highlights</h3>
            <div className="mt-3 space-y-2.5">
              {workspace.projects.length === 0 ? (
                <p className="text-xs text-[#8E95A3]">Add projects in Module 04 to automatically include them in your resume export.</p>
              ) : (
                workspace.projects.slice(0, 3).map((p) => (
                  <div key={p.id} className="rounded-lg border border-white/8 bg-[#0B0C10] p-3">
                    <p className="text-xs font-semibold text-white">{p.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#8E95A3]">{p.techStack.join(' · ')}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
