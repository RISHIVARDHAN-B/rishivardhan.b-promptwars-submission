import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Bot,
  Briefcase,
  CheckCircle2,
  Compass,
  FolderKanban,
  GraduationCap,
  Map as MapIcon,
  Sparkles,
  Target,
  Timer,
  UserCheck,
} from 'lucide-react';
import { BrandLogo } from './ui/BrandLogo';

interface LandingPageProps {
  isAuthenticated: boolean;
  onStartJourney: () => void;
  onExplore: () => void;
}

const MODULES = [
  {
    num: '01',
    title: 'Discover',
    tagline: 'From career confusion to grounded direction',
    summary:
      'Complete an interactive assessment of your interests, working styles, and existing skills. Gemini analyzes your responses to suggest realistic career pathways—never claiming certainty, always explaining why each direction fits.',
    highlights: ['Interests & working style assessment', 'Beginner-friendly starting steps', 'Explainable pathway comparisons'],
    icon: Compass,
  },
  {
    num: '02',
    title: 'Roadmap',
    tagline: 'Convert goals into editable weekly stages',
    summary:
      'Generate a structured beginner-to-advanced roadmap calibrated to your experience level and weekly study hours. Edit milestones, track dependencies, and check off weekly progress.',
    highlights: ['Custom & role-based roadmaps', 'Weekly milestones & skill dependencies', 'Editable hours and stages'],
    icon: MapIcon,
  },
  {
    num: '03',
    title: 'Learn & Upskill',
    tagline: 'Structured skills paired with verified docs',
    summary:
      'Practice with verified documentation (MDN, React, PostgreSQL, CS50, freeCodeCamp) and ask your AI tutor to explain tricky concepts, debug errors, or generate targeted exercises.',
    highlights: ['Verified documentation & courses', 'AI concept & error explanations', '7-day spaced revision plans'],
    icon: GraduationCap,
  },
  {
    num: '04',
    title: 'Build & Showcase',
    tagline: 'Prove what you know through real projects',
    summary:
      'Turn passive tutorials into shippable portfolio work. Generate tailored project blueprints, track build tasks, attach GitHub and live links, and request AI reviews of your project framing.',
    highlights: ['Skill-matched project blueprints', 'Step-by-step build task lists', 'Portfolio showcase & AI feedback'],
    icon: FolderKanban,
  },
  {
    num: '05',
    title: 'Opportunities',
    tagline: 'Transparent hackathons, open source & programs',
    summary:
      'Browse curated hackathons, open-source mentorships, and student programs strictly from identifiable sources—always displaying the source domain, eligibility, and last-verified date.',
    highlights: ['Category & keyword filtering', 'Bookmark & application pipeline', 'No fabricated listings'],
    icon: Sparkles,
  },
  {
    num: '06',
    title: 'Professional Identity',
    tagline: 'Honest resumes, bios & GitHub positioning',
    summary:
      'Build and export a clean resume from your actual skills and projects, parse existing PDFs, and refine LinkedIn headlines and 60-second interview introductions without fabricated claims.',
    highlights: ['Interactive resume editor & print export', 'PDF extraction & AI polish', 'GitHub & LinkedIn guidance'],
    icon: UserCheck,
  },
  {
    num: '07',
    title: 'Internship Prep',
    tagline: 'Technical & HR mock interviews with real feedback',
    summary:
      'Practice technical, behavioral, and communication interviews with constructive AI feedback, track your applications, and work through a structured readiness checklist.',
    highlights: ['Simulated Technical & HR rounds', 'Constructive answer coaching', 'Verified vs external application tags'],
    icon: Briefcase,
  },
  {
    num: '08',
    title: 'Your AI Career Agent',
    tagline: 'Context-aware companion connected to your workspace',
    summary:
      'Ask what to learn next, create study tasks directly from chat, brainstorm portfolio projects, or adjust your roadmap—grounded in your live PostgreSQL profile and progress.',
    highlights: ['Understands your skills & roadmap', 'Executes workspace actions directly', 'Practical guidance without hype'],
    icon: Bot,
  },
];

const FAQS = [
  {
    q: 'How is CareerOS different from a job board or AI chatbot?',
    a: 'Job boards only list openings, and generic chatbots forget your goals every session. CareerOS unifies your discovery assessment, editable roadmap, skill tracking, project workspace, resume, mock interviews, and daily focus discipline in one connected system.',
  },
  {
    q: 'Does CareerOS fabricate courses, jobs, or resume achievements?',
    a: 'No. Verified learning resources and student opportunities come strictly from identifiable official sources with source labels and verification dates. Resume and project assistants work exclusively from the real details you provide.',
  },
  {
    q: 'What happens if I miss a study day in the Discipline Engine?',
    a: 'CareerOS encourages sustainable consistency without guilt or punitive penalties. If you miss a day, you get a supportive restart prompt and realistic recalibration for your weekly study hours.',
  },
];

export function LandingPage({ isAuthenticated, onStartJourney, onExplore }: LandingPageProps) {
  const [activeModuleIndex, setActiveModuleIndex] = useState(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [orbImgFailed, setOrbImgFailed] = useState(false);
  const [deskImgFailed, setDeskImgFailed] = useState(false);

  const activeModule = MODULES[activeModuleIndex];
  const ActiveIcon = activeModule.icon;

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F4F4F6]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-white/8 bg-[#0B0C10]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-4">
          <a href="#top" className="whitespace-nowrap shrink-0">
            <BrandLogo />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#9CA3AF]">
            <a href="#modules" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Modules
            </a>
            <a href="#discipline" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Discipline
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#faq" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              onClick={onStartJourney}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#FF4D6D] to-[#FF7A33] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{isAuthenticated ? 'Open Workspace' : 'Start Your Journey'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="mx-auto max-w-[1280px] px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-stretch">
            <motion.div
              className="flex flex-col justify-center lg:col-span-6"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="mb-4 text-xs font-medium tracking-wide text-[#FFB703]">
                From Career Confusion to Career Clarity
              </p>

              <h1
                className="font-display font-bold tracking-tight text-white"
                style={{
                  fontSize: 'clamp(2.35rem, 4.2vw, 3.85rem)',
                  lineHeight: 1.08,
                  textWrap: 'balance',
                }}
              >
                Your Future Deserves a System.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#A1A7B3] sm:text-lg">
                Discover your direction. Build your skills. Create your identity. Become career-ready with your personal AI career operating system.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  onClick={onStartJourney}
                  className="inline-flex items-center gap-2.5 rounded-lg bg-gradient-to-r from-[#FF4D6D] via-[#FF7A33] to-[#FFB703] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#FF4D6D]/15 transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{isAuthenticated ? 'Go to Dashboard' : 'Start Your Journey'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  onClick={onExplore}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#13151B] px-5 py-3 text-sm font-medium text-[#E5E7EB] transition-colors hover:border-white/25 hover:bg-[#181B23] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Explore CareerOS</span>
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#8E95A3]">
                <span>Built for Gen Z students &amp; early builders</span>
                <span aria-hidden="true">·</span>
                <span>8 integrated career modules</span>
                <span aria-hidden="true">·</span>
                <span>Persistent roadmaps &amp; discipline tracking</span>
              </div>
            </motion.div>

            {/* Right Dominant Focal Visual */}
            <motion.div
              className="lg:col-span-6"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="relative h-full min-h-[300px] overflow-hidden rounded-xl border border-white/10 bg-[#13151B]">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_careeros_system_1796327297741.jpg"
                    alt="CareerOS trajectory architecture"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[300px] flex-col items-center justify-center bg-gradient-to-br from-[#13151B] via-[#1A1620] to-[#0B0C10] p-8 text-center">
                    <Compass className="h-10 w-10 text-[#FF7A33]" />
                    <p className="mt-3 font-display text-lg font-semibold text-white">CareerOS Navigation Core</p>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0C10] via-transparent to-transparent opacity-80" />
                <div className="absolute right-5 bottom-5 left-5 flex flex-wrap items-end justify-between gap-4 border-t border-white/10 pt-4">
                  <div>
                    <p className="text-xs font-medium text-[#FFB703]">Brand Philosophy</p>
                    <p className="mt-0.5 text-sm font-medium text-white">
                      &ldquo;Your career is not something you find. It is something you build.&rdquo;
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* 4-column summary row below hero split */}
          <div className="mt-12 grid grid-cols-1 gap-4 border-t border-white/8 pt-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-white/8 bg-[#13151B] p-5">
              <p className="font-mono text-xs text-[#FF4D6D] tabular-nums">01 — 02</p>
              <h2 className="mt-2 font-display text-base font-semibold text-white">Direction &amp; Roadmaps</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
                Turn open-ended curiosity into calibrated weekly stages with clear skill dependencies.
              </p>
            </div>
            <div className="rounded-lg border border-white/8 bg-[#13151B] p-5">
              <p className="font-mono text-xs text-[#FF7A33] tabular-nums">03 — 04</p>
              <h2 className="mt-2 font-display text-base font-semibold text-white">Skills &amp; Real Builds</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
                Combine official technical documentation with practical projects you can actually showcase.
              </p>
            </div>
            <div className="rounded-lg border border-white/8 bg-[#13151B] p-5">
              <p className="font-mono text-xs text-[#FFB703] tabular-nums">05 — 07</p>
              <h2 className="mt-2 font-display text-base font-semibold text-white">Identity &amp; Interviews</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
                Export grounded resumes, discover verifiable student programs, and rehearse mock interviews.
              </p>
            </div>
            <div className="rounded-lg border border-white/8 bg-[#13151B] p-5">
              <p className="font-mono text-xs text-[#10B981] tabular-nums">08 + ENGINE</p>
              <h2 className="mt-2 font-display text-base font-semibold text-white">Agent &amp; Daily Discipline</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
                Stay consistent with deep focus timers, habit check-ins, XP milestones, and AI guidance.
              </p>
            </div>
          </div>
        </section>

        {/* Interactive 8 Modules Architecture */}
        <section id="modules" className="border-t border-white/8 bg-[#0E1015] py-20">
          <div className="mx-auto max-w-[1280px] px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#FF7A33]">Modular Architecture</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl" style={{ textWrap: 'balance' }}>
                Eight connected modules built for real momentum.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#9CA3AF]">
                Select any module below to inspect how CareerOS replaces scattered spreadsheets, generic chat threads, and tutorial paralysis.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Module Selector List */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
                {MODULES.map((mod, idx) => {
                  const active = idx === activeModuleIndex;
                  const ModIcon = mod.icon;
                  return (
                    <button
                      key={mod.num}
                      onClick={() => setActiveModuleIndex(idx)}
                      className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#FF7A33]/50 bg-[#181B23] text-white'
                          : 'border-white/6 bg-[#13151B]/60 text-[#9CA3AF] hover:border-white/15 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-xs text-[#FF7A33] tabular-nums shrink-0">
                          {mod.num}.
                        </span>
                        <ModIcon className="h-4 w-4 shrink-0 text-[#C7CAD3]" />
                        <span className="truncate text-sm font-medium">{mod.title}</span>
                      </div>
                      <ArrowRight
                        className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                          active ? 'translate-x-0.5 text-[#FFB703]' : 'opacity-40'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Active Module Interactive Preview */}
              <div className="lg:col-span-7">
                <div className="flex h-full flex-col justify-between rounded-xl border border-white/10 bg-[#13151B] p-7">
                  <div>
                    <div className="flex items-center justify-between gap-4 border-b border-white/8 pb-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#181B23] text-[#FF7A33]">
                          <ActiveIcon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-mono text-xs text-[#9CA3AF] tabular-nums">
                            Module {activeModule.num}
                          </p>
                          <h3 className="font-display text-xl font-bold text-white">
                            {activeModule.title}
                          </h3>
                        </div>
                      </div>
                      <button
                        onClick={onStartJourney}
                        className="rounded-lg border border-white/12 bg-[#181B23] px-3.5 py-2 text-xs font-medium text-white hover:border-[#FF7A33]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Try in Workspace
                      </button>
                    </div>

                    <p className="mt-5 text-base font-medium text-[#FFB703]">{activeModule.tagline}</p>
                    <p className="mt-3 text-sm leading-relaxed text-[#C7CAD3]">{activeModule.summary}</p>

                    <div className="mt-6 space-y-2.5">
                      {activeModule.highlights.map((item) => (
                        <div key={item} className="flex items-center gap-2.5 text-sm text-[#E5E7EB]">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Contextual Visual Preview */}
                  <div className="mt-8 grid grid-cols-1 gap-4 border-t border-white/8 pt-6 sm:grid-cols-2">
                    <div className="overflow-hidden rounded-lg border border-white/8 bg-[#0B0C10]">
                      {!deskImgFailed ? (
                        <img
                          src="/src/assets/images/showcase_project_preview_1796327298457.jpg"
                          alt="Developer build workspace"
                          referrerPolicy="no-referrer"
                          onError={() => setDeskImgFailed(true)}
                          className="h-36 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-36 items-center justify-center text-xs text-[#9CA3AF]">
                          Project Workspace
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-4 rounded-lg border border-white/8 bg-[#0B0C10] p-4">
                      {!orbImgFailed ? (
                        <img
                          src="/src/assets/images/module_ai_agent_orb_1796327297833.jpg"
                          alt="CareerOS AI Agent Core"
                          referrerPolicy="no-referrer"
                          onError={() => setOrbImgFailed(true)}
                          className="h-20 w-20 rounded-lg object-cover shrink-0"
                        />
                      ) : (
                        <Bot className="h-10 w-10 text-[#FF7A33] shrink-0" />
                      )}
                      <div>
                        <p className="text-xs font-medium text-[#FF7A33]">Connected AI Layer</p>
                        <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
                          Every module feeds live progress into your AI Career Agent for context-aware advice.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Career Discipline Engine Spotlight */}
        <section id="discipline" className="border-t border-white/8 py-20">
          <div className="mx-auto max-w-[1280px] px-6">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6">
                <p className="text-xs font-medium text-[#10B981]">Career Discipline Engine</p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl" style={{ textWrap: 'balance' }}>
                  Consistency beats intensity. Build habits that compound.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#9CA3AF]">
                  Most students know what they should learn—they struggle to show up consistently week after week. The Career Discipline Engine turns big career ambitions into calm daily execution.
                </p>

                <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-white/8 bg-[#13151B] p-4">
                    <Timer className="h-4 w-4 text-[#FF4D6D]" />
                    <h3 className="mt-2.5 text-sm font-semibold text-white">Focus Timer &amp; Study Blocks</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
                      25m / 50m deep work timer tied directly to your roadmap tasks and XP rewards.
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/8 bg-[#13151B] p-4">
                    <Target className="h-4 w-4 text-[#FFB703]" />
                    <h3 className="mt-2.5 text-sm font-semibold text-white">Healthy Restart System</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
                      Missed a day? CareerOS never shames you—restart smoothly with recalibrated weekly goals.
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-xl border border-white/10 bg-[#13151B] p-6">
                  <div className="flex items-center justify-between border-b border-white/8 pb-4">
                    <div>
                      <p className="text-xs text-[#9CA3AF]">Sample Daily Execution View</p>
                      <p className="font-display text-base font-semibold text-white">Today&apos;s Priorities &amp; Focus Cadence</p>
                    </div>
                    <span className="font-mono text-xs text-[#10B981] tabular-nums">25:00 Focus</span>
                  </div>

                  <div className="mt-5 space-y-3">
                    {[
                      { label: 'Review TypeScript Generics handbook section', tag: 'Learn · 45m', done: true },
                      { label: 'Ship responsive sidebar navigation task', tag: 'Project · 60m', done: true },
                      { label: 'Practice 1 technical interview question', tag: 'Prep · 20m', done: false },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between rounded-lg border border-white/6 bg-[#0B0C10] px-4 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <CheckCircle2
                            className={`h-4 w-4 shrink-0 ${
                              row.done ? 'text-[#10B981]' : 'text-white/25'
                            }`}
                          />
                          <span className={`text-sm ${row.done ? 'text-[#9CA3AF] line-through' : 'text-white'}`}>
                            {row.label}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-[#8E95A3] tabular-nums">{row.tag}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-t border-white/8 bg-[#0E1015] py-20">
          <div className="mx-auto max-w-[1280px] px-6">
            <h2 className="font-display text-3xl font-bold tracking-tight text-white">
              From sign-in to a personalized roadmap in minutes.
            </h2>
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                {
                  step: '01. Discover & Calibrate',
                  desc: 'Tell CareerOS your educational stage, existing skills, interests, and weekly study hours. Run an AI discovery check if you are still exploring.',
                },
                {
                  step: '02. Engineer Your Plan',
                  desc: 'Receive an editable multi-stage roadmap paired with verified resources, project blueprints, and a personalized daily priority queue.',
                },
                {
                  step: '03. Build, Track & Apply',
                  desc: 'Log focus sessions, ship real projects to your showcase, export an honest resume, and practice mock interviews with your AI Career Agent.',
                },
              ].map((item) => (
                <div key={item.step} className="rounded-xl border border-white/8 bg-[#13151B] p-6">
                  <h3 className="font-display text-lg font-semibold text-white">{item.step}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#9CA3AF]">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t border-white/8 py-20">
          <div className="mx-auto max-w-[900px] px-6">
            <h2 className="font-display text-3xl font-bold tracking-tight text-white">
              Frequently Asked Questions
            </h2>
            <div className="mt-8 divide-y divide-white/8 border-y border-white/8">
              {FAQS.map((item) => (
                <div key={item.q} className="py-6">
                  <h3 className="font-display text-base font-semibold text-white">{item.q}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">{item.a}</p>
                </div>
              ))}
            </div>

            <div className="mt-14 rounded-xl border border-white/10 bg-[#13151B] p-8 text-center">
              <h3 className="font-display text-2xl font-bold text-white">
                Stop guessing your future. Start engineering it.
              </h3>
              <p className="mt-2 text-sm text-[#9CA3AF]">
                CareerOS — Your Career. Your System. Your Future.
              </p>
              <button
                onClick={onStartJourney}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#FF4D6D] to-[#FF7A33] px-6 py-3 text-sm font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
              >
                <span>{isAuthenticated ? 'Open Workspace' : 'Start Your Journey'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/8 py-8">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-6 text-xs text-[#8E95A3] sm:flex-row">
          <BrandLogo size={22} />
          <p>CareerOS — Personal AI Career Development Operating System</p>
        </div>
      </footer>
    </div>
  );
}
