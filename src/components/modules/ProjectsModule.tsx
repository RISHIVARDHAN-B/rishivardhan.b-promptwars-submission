import React, { useState } from 'react';
import { CheckCircle2, Circle, ExternalLink, FolderKanban, Github, Loader2, Plus, Sparkles, Star, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { safeExternalUrl } from '../../lib/utils';
import { MarkdownBlock } from '../ui/MarkdownBlock';

export function ProjectsModule() {
  const { workspace, apiFetch, refreshWorkspace } = useAuth();
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [techStackInput, setTechStackInput] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [generatedTasks, setGeneratedTasks] = useState<Array<{ title: string; description: string }>>([]);

  const [generatingIdea, setGeneratingIdea] = useState(false);
  const [creating, setCreating] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'workspace' | 'showcase'>('workspace');

  if (!workspace) return null;

  const generateIdea = async () => {
    setGeneratingIdea(true);
    try {
      const idea = await apiFetch<{
        title: string;
        summary: string;
        techStack: string[];
        tasks: Array<{ title: string; description: string }>;
      }>('/api/ai/project-idea', {
        method: 'POST',
        body: JSON.stringify({ difficulty }),
      });
      setTitle(idea.title);
      setSummary(idea.summary);
      setTechStackInput(idea.techStack.join(', '));
      setGeneratedTasks(idea.tasks);
    } finally {
      setGeneratingIdea(false);
    }
  };

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    try {
      await apiFetch('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          summary: summary.trim(),
          difficulty,
          techStack: techStackInput
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          githubUrl,
          liveUrl,
          tasks: generatedTasks,
        }),
      });
      setTitle('');
      setSummary('');
      setTechStackInput('');
      setGithubUrl('');
      setLiveUrl('');
      setGeneratedTasks([]);
      await refreshWorkspace();
    } finally {
      setCreating(false);
    }
  };

  const toggleProjectTask = async (taskId: string, current: boolean) => {
    await apiFetch(`/api/project-tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isCompleted: !current }),
    });
    await refreshWorkspace();
  };

  const toggleShowcase = async (projectId: string, current: boolean) => {
    await apiFetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isShowcased: !current, status: !current ? 'Completed' : 'In Progress' }),
    });
    await refreshWorkspace();
  };

  const reviewProject = async (projectId: string) => {
    setReviewingId(projectId);
    try {
      await apiFetch(`/api/projects/${projectId}/review`, { method: 'POST' });
      await refreshWorkspace();
    } finally {
      setReviewingId(null);
    }
  };

  const deleteProject = async (projectId: string) => {
    await apiFetch(`/api/projects/${projectId}`, { method: 'DELETE' });
    await refreshWorkspace();
  };

  const displayedProjects =
    viewMode === 'showcase' ? workspace.projects.filter((p) => p.isShowcased) : workspace.projects;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#FF7A33]">Module 04 · Build &amp; Showcase</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white">Practical Project Workspace</h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Generate tailored project ideas, track build tasks, link repositories, and curate your portfolio showcase.
          </p>
        </div>

        <div className="flex rounded-lg border border-white/10 bg-[#13151B] p-1">
          <button
            onClick={() => setViewMode('workspace')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
              viewMode === 'workspace' ? 'bg-[#181B23] text-white' : 'text-[#8E95A3] hover:text-white'
            }`}
          >
            All Projects ({workspace.projects.length})
          </button>
          <button
            onClick={() => setViewMode('showcase')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
              viewMode === 'showcase' ? 'bg-[#181B23] text-white' : 'text-[#8E95A3] hover:text-white'
            }`}
          >
            Portfolio Showcase ({workspace.projects.filter((p) => p.isShowcased).length})
          </button>
        </div>
      </div>

      {viewMode === 'workspace' && (
        <form onSubmit={createProject} className="rounded-xl border border-white/10 bg-[#13151B] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-white">Create or Generate a Project</h2>
            <button
              type="button"
              onClick={generateIdea}
              disabled={generatingIdea}
              className="inline-flex items-center gap-2 rounded-lg border border-[#FF7A33]/50 bg-[#FF7A33]/10 px-3.5 py-2 text-xs font-semibold text-[#FFB703] hover:bg-[#FF7A33]/20 cursor-pointer disabled:opacity-50"
            >
              {generatingIdea ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              <span>{generatingIdea ? 'Generating Idea…' : 'AI Project Idea Generator'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Project Title"
              className="sm:col-span-2 rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white"
            />
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-2 text-sm text-white"
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>

          <textarea
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="What problem does this project solve and what are the key features?"
            className="w-full rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              type="text"
              value={techStackInput}
              onChange={(e) => setTechStackInput(e.target.value)}
              placeholder="Tech stack (comma-separated)"
              className="rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white"
            />
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="GitHub repo URL (optional)"
              className="rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white"
            />
            <input
              type="url"
              value={liveUrl}
              onChange={(e) => setLiveUrl(e.target.value)}
              placeholder="Live demo URL (optional)"
              className="rounded-lg border border-white/12 bg-[#0B0C10] px-3.5 py-2 text-sm text-white"
            />
          </div>

          {generatedTasks.length > 0 && (
            <div className="rounded-lg border border-white/8 bg-[#0B0C10] p-3 text-xs text-[#C7CAD3]">
              <p className="font-semibold text-[#10B981]">Generated Build Breakdown ({generatedTasks.length} steps):</p>
              <ul className="mt-1.5 list-disc pl-4 space-y-0.5">
                {generatedTasks.map((t, i) => (
                  <li key={i}>{t.title}</li>
                ))}
              </ul>
            </div>
          )}

          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#FF4D6D] to-[#FF7A33] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{creating ? 'Saving…' : 'Create Project'}</span>
          </button>
        </form>
      )}

      {/* Project List */}
      {displayedProjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/12 bg-[#13151B]/50 p-10 text-center">
          <FolderKanban className="mx-auto h-8 w-8 text-[#FF7A33]" />
          <p className="mt-3 text-sm font-medium text-white">
            {viewMode === 'showcase' ? 'No showcased projects yet' : 'No projects in your workspace yet'}
          </p>
          <p className="mt-1 text-xs text-[#8E95A3]">
            Use the AI Project Idea Generator above to start building practical proof of your skills.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {displayedProjects.map((proj) => {
            const ghHref = safeExternalUrl(proj.githubUrl);
            const liveHref = safeExternalUrl(proj.liveUrl);
            return (
              <div key={proj.id} className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#13151B] p-6">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#FFB703]">
                        {proj.difficulty} · {proj.status}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold text-white">{proj.title}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleShowcase(proj.id, proj.isShowcased)}
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                          proj.isShowcased
                            ? 'border-[#FFB703]/50 bg-[#FFB703]/15 text-[#FFB703]'
                            : 'border-white/12 bg-[#0B0C10] text-[#9CA3AF] hover:text-white'
                        }`}
                      >
                        <Star className="h-3 w-3" />
                        <span>{proj.isShowcased ? 'Showcased' : 'Showcase'}</span>
                      </button>
                      <button
                        onClick={() => deleteProject(proj.id)}
                        className="rounded p-1.5 text-[#8E95A3] hover:text-[#FF4D6D] cursor-pointer"
                        title="Delete project"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-[#C7CAD3]">{proj.summary}</p>
                  {proj.techStack.length > 0 && (
                    <p className="mt-2.5 text-xs text-[#8E95A3]">Stack: {proj.techStack.join(' · ')}</p>
                  )}

                  {proj.tasks && proj.tasks.length > 0 && (
                    <div className="mt-4 space-y-1.5 border-t border-white/8 pt-4">
                      <p className="text-xs font-medium text-white">Development Tasks</p>
                      {proj.tasks.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => toggleProjectTask(t.id, t.isCompleted)}
                          className="flex w-full items-center gap-2.5 rounded py-1 text-left text-xs hover:text-white cursor-pointer"
                        >
                          {t.isCompleted ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                          ) : (
                            <Circle className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                          )}
                          <span className={t.isCompleted ? 'text-[#6B7280] line-through' : 'text-[#D1D5DB]'}>
                            {t.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {proj.aiReviewNotes && (
                    <div className="mt-4 rounded-lg border border-white/8 bg-[#0B0C10] p-3.5">
                      <p className="mb-1 text-xs font-medium text-[#10B981]">AI Project Review</p>
                      <MarkdownBlock content={proj.aiReviewNotes} />
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
                  <div className="flex items-center gap-3 text-xs">
                    {ghHref && (
                      <a
                        href={ghHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#C7CAD3] hover:text-white"
                      >
                        <Github className="h-3.5 w-3.5" />
                        <span>Repository</span>
                      </a>
                    )}
                    {liveHref && (
                      <a
                        href={liveHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#FFB703] hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Live Demo</span>
                      </a>
                    )}
                  </div>

                  <button
                    onClick={() => reviewProject(proj.id)}
                    disabled={reviewingId === proj.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#0B0C10] px-3 py-1.5 text-xs font-medium text-white hover:border-[#FF7A33] cursor-pointer disabled:opacity-50"
                  >
                    {reviewingId === proj.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-[#FF7A33]" />
                    )}
                    <span>{reviewingId === proj.id ? 'Reviewing…' : 'AI Review'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
