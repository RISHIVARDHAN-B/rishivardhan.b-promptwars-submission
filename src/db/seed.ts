import { db } from './index.ts';
import { careerPaths, learningResources, opportunities, skills } from './schema.ts';
import { count } from 'drizzle-orm';

let catalogSeededPromise: Promise<void> | null = null;

export async function ensureCatalogSeeded() {
  if (!catalogSeededPromise) {
    catalogSeededPromise = seedCatalogInternal().catch((err) => {
      catalogSeededPromise = null;
      throw err;
    });
  }
  return catalogSeededPromise;
}

async function seedCatalogInternal() {
  const [{ value: pathCount }] = await db.select({ value: count() }).from(careerPaths);
  if (pathCount === 0) {
    await db
      .insert(careerPaths)
      .values([
        {
          slug: 'frontend-developer',
          title: 'Frontend Developer',
          summary: 'Build fast, accessible, interactive web interfaces using modern JavaScript, TypeScript, React, and design systems.',
          requiredSkills: ['HTML & CSS', 'TypeScript', 'React', 'Tailwind CSS', 'Web Accessibility', 'Git & GitHub'],
          starterSteps: ['Master semantic HTML & Flexbox/Grid', 'Build 3 interactive TypeScript + React apps', 'Publish a responsive portfolio'],
          avgTimelineWeeks: 14,
        },
        {
          slug: 'backend-developer',
          title: 'Backend Developer',
          summary: 'Design APIs, databases, authentication systems, and scalable server-side architectures.',
          requiredSkills: ['Node.js', 'PostgreSQL', 'REST APIs', 'Authentication', 'Docker', 'System Design'],
          starterSteps: ['Learn Node.js & Express fundamentals', 'Design normalized PostgreSQL schemas', 'Build an authenticated API service'],
          avgTimelineWeeks: 16,
        },
        {
          slug: 'full-stack-developer',
          title: 'Full Stack Developer',
          summary: 'Ship complete end-to-end web products combining modern frontend interfaces with relational databases and APIs.',
          requiredSkills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'REST APIs', 'Git & GitHub'],
          starterSteps: ['Pair React UI with Express API routes', 'Persist data in PostgreSQL with Drizzle', 'Deploy a full-stack capstone project'],
          avgTimelineWeeks: 20,
        },
        {
          slug: 'ai-ml-engineer',
          title: 'AI/ML Engineer',
          summary: 'Build applied AI systems, vector retrieval pipelines, model evaluations, and intelligent applications.',
          requiredSkills: ['Python', 'Machine Learning', 'LLM APIs', 'SQL', 'Data Structures', 'Vector Retrieval'],
          starterSteps: ['Strengthen Python & NumPy foundations', 'Build structured LLM + RAG workflows', 'Ship an evaluated AI application'],
          avgTimelineWeeks: 22,
        },
        {
          slug: 'data-analyst',
          title: 'Data Analyst',
          summary: 'Turn raw datasets into clear decisions using SQL, Python, statistical reasoning, and interactive visualizations.',
          requiredSkills: ['SQL', 'Python', 'Data Visualization', 'Statistics', 'Spreadsheets', 'Storytelling'],
          starterSteps: ['Write analytical SQL window queries', 'Analyze public datasets in Python', 'Publish 2 visual case studies'],
          avgTimelineWeeks: 14,
        },
        {
          slug: 'cybersecurity-analyst',
          title: 'Cybersecurity Analyst',
          summary: 'Protect applications and infrastructure through threat modeling, network analysis, and OWASP security practices.',
          requiredSkills: ['Network Security', 'Linux', 'OWASP Top 10', 'Threat Modeling', 'Python', 'Security Auditing'],
          starterSteps: ['Learn networking & Linux CLI basics', 'Practice OWASP web security labs', 'Document a security audit report'],
          avgTimelineWeeks: 18,
        },
        {
          slug: 'ui-ux-designer',
          title: 'UI/UX Designer',
          summary: 'Research user workflows, architect clear information hierarchies, and craft high-precision interfaces in Figma.',
          requiredSkills: ['Figma', 'User Research', 'Design Systems', 'Prototyping', 'Web Accessibility', 'Visual Hierarchy'],
          starterSteps: ['Study typography and spatial systems', 'Run 3 user interviews and wireframes', 'Publish 2 end-to-end Figma case studies'],
          avgTimelineWeeks: 14,
        },
        {
          slug: 'cloud-engineer',
          title: 'Cloud Engineer',
          summary: 'Automate deployments, containerize workloads, and manage resilient cloud infrastructure and observability.',
          requiredSkills: ['Linux', 'Docker', 'Kubernetes', 'CI/CD', 'Networking', 'Infrastructure as Code'],
          starterSteps: ['Containerize a web app with Docker', 'Configure automated CI/CD pipelines', 'Deploy services to managed cloud infrastructure'],
          avgTimelineWeeks: 18,
        },
      ])
      .onConflictDoNothing();
  }

  const [{ value: skillCount }] = await db.select({ value: count() }).from(skills);
  if (skillCount === 0) {
    await db
      .insert(skills)
      .values([
        { name: 'HTML & CSS', category: 'Frontend', description: 'Semantic markup, responsive layouts, CSS Grid & Flexbox', difficultyLevel: 'Beginner' },
        { name: 'TypeScript', category: 'Engineering', description: 'Static type systems for scalable JavaScript applications', difficultyLevel: 'Intermediate' },
        { name: 'React', category: 'Frontend', description: 'Component architecture, hooks, state management, and performance', difficultyLevel: 'Intermediate' },
        { name: 'Tailwind CSS', category: 'Frontend', description: 'Utility-first styling systems and responsive tokens', difficultyLevel: 'Beginner' },
        { name: 'Node.js', category: 'Backend', description: 'Server-side JavaScript runtime, Express APIs, and async patterns', difficultyLevel: 'Intermediate' },
        { name: 'PostgreSQL', category: 'Database', description: 'Relational modeling, indexing, transactions, and pgvector', difficultyLevel: 'Intermediate' },
        { name: 'SQL', category: 'Data', description: 'Analytical queries, joins, aggregations, and query tuning', difficultyLevel: 'Beginner' },
        { name: 'Python', category: 'AI & Data', description: 'Core programming, scripting, data analysis, and AI tooling', difficultyLevel: 'Beginner' },
        { name: 'Machine Learning', category: 'AI & Data', description: 'Supervised/unsupervised learning, evaluation, and pipelines', difficultyLevel: 'Advanced' },
        { name: 'LLM APIs', category: 'AI & Data', description: 'Structured outputs, function calling, embeddings, and RAG', difficultyLevel: 'Intermediate' },
        { name: 'Git & GitHub', category: 'Workflow', description: 'Version control, branching, pull requests, and collaboration', difficultyLevel: 'Beginner' },
        { name: 'Docker', category: 'Cloud', description: 'Containerizing apps and reproducible development environments', difficultyLevel: 'Intermediate' },
        { name: 'Figma', category: 'Design', description: 'Interface design, auto-layout, components, and interactive prototypes', difficultyLevel: 'Beginner' },
        { name: 'OWASP Top 10', category: 'Security', description: 'Web application vulnerabilities and secure coding defenses', difficultyLevel: 'Intermediate' },
        { name: 'System Design', category: 'Architecture', description: 'Scalability, caching, queues, and API boundaries', difficultyLevel: 'Advanced' },
        { name: 'Data Visualization', category: 'Data', description: 'Clear chart selection, dashboards, and quantitative storytelling', difficultyLevel: 'Beginner' },
      ])
      .onConflictDoNothing();
  }

  const [{ value: resourceCount }] = await db.select({ value: count() }).from(learningResources);
  if (resourceCount === 0) {
    await db
      .insert(learningResources)
      .values([
        {
          title: 'MDN Web Docs: Learn Web Development',
          provider: 'Mozilla (MDN)',
          url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development',
          resourceType: 'Documentation',
          category: 'Frontend',
          difficulty: 'Beginner',
          estimatedMinutes: 120,
          description: 'Official structured guide covering HTML, CSS, JavaScript, and web accessibility.',
          isVerifiedSource: true,
        },
        {
          title: 'React Official Documentation (Learn React)',
          provider: 'React Team',
          url: 'https://react.dev/learn',
          resourceType: 'Documentation',
          category: 'Frontend',
          difficulty: 'Beginner',
          estimatedMinutes: 90,
          description: 'Interactive official guide to components, state, effects, and modern React architecture.',
          isVerifiedSource: true,
        },
        {
          title: 'The TypeScript Handbook',
          provider: 'Microsoft TypeScript',
          url: 'https://www.typescriptlang.org/docs/handbook/intro.html',
          resourceType: 'Documentation',
          category: 'Engineering',
          difficulty: 'Intermediate',
          estimatedMinutes: 75,
          description: 'Authoritative guide to TypeScript types, narrowing, generics, and type inference.',
          isVerifiedSource: true,
        },
        {
          title: 'PostgreSQL Official Tutorial',
          provider: 'PostgreSQL Global Development Group',
          url: 'https://www.postgresql.org/docs/current/tutorial.html',
          resourceType: 'Documentation',
          category: 'Database',
          difficulty: 'Beginner',
          estimatedMinutes: 60,
          description: 'Official hands-on introduction to SQL tables, joins, aggregates, and transactions.',
          isVerifiedSource: true,
        },
        {
          title: 'Python Official Tutorial',
          provider: 'Python Software Foundation',
          url: 'https://docs.python.org/3/tutorial/',
          resourceType: 'Documentation',
          category: 'AI & Data',
          difficulty: 'Beginner',
          estimatedMinutes: 90,
          description: 'Core Python syntax, data structures, modules, and standard library fundamentals.',
          isVerifiedSource: true,
        },
        {
          title: 'Kaggle Learn: Intro to Machine Learning & Pandas',
          provider: 'Kaggle',
          url: 'https://www.kaggle.com/learn',
          resourceType: 'Interactive Course',
          category: 'AI & Data',
          difficulty: 'Beginner',
          estimatedMinutes: 180,
          description: 'Free hands-on micro-courses in Python, Pandas, SQL, and Machine Learning.',
          isVerifiedSource: true,
        },
        {
          title: 'freeCodeCamp Full Curriculum',
          provider: 'freeCodeCamp',
          url: 'https://www.freecodecamp.org/learn/',
          resourceType: 'Interactive Course',
          category: 'Full Stack',
          difficulty: 'Beginner',
          estimatedMinutes: 300,
          description: 'Project-based certifications covering Responsive Web Design, JS Algorithms, and Backend APIs.',
          isVerifiedSource: true,
        },
        {
          title: 'CS50x: Introduction to Computer Science',
          provider: 'Harvard University (edX / CS50)',
          url: 'https://cs50.harvard.edu/x/',
          resourceType: 'Video & Labs',
          category: 'Computer Science',
          difficulty: 'Beginner',
          estimatedMinutes: 240,
          description: 'Renowned foundational computer science lectures and problem sets covering C, Python, SQL, and Web.',
          isVerifiedSource: true,
        },
        {
          title: 'OWASP Top Ten Web Application Security Risks',
          provider: 'OWASP Foundation',
          url: 'https://owasp.org/www-project-top-ten/',
          resourceType: 'Documentation',
          category: 'Security',
          difficulty: 'Intermediate',
          estimatedMinutes: 60,
          description: 'Standard awareness document for developers detailing critical web security risks and mitigations.',
          isVerifiedSource: true,
        },
        {
          title: 'Docker Getting Started Guide',
          provider: 'Docker',
          url: 'https://docs.docker.com/get-started/',
          resourceType: 'Documentation',
          category: 'Cloud',
          difficulty: 'Intermediate',
          estimatedMinutes: 60,
          description: 'Step-by-step official walkthrough on containers, images, Dockerfiles, and Compose.',
          isVerifiedSource: true,
        },
        {
          title: 'web.dev Learn Accessibility & Core Web Vitals',
          provider: 'Google Chrome Developers',
          url: 'https://web.dev/learn',
          resourceType: 'Interactive Guide',
          category: 'Frontend',
          difficulty: 'Intermediate',
          estimatedMinutes: 90,
          description: 'Practical courses on accessibility, CSS layout, performance, and responsive web design.',
          isVerifiedSource: true,
        },
        {
          title: 'Figma Learn: Design Basics',
          provider: 'Figma',
          url: 'https://help.figma.com/hc/en-us/categories/360002051613',
          resourceType: 'Documentation',
          category: 'Design',
          difficulty: 'Beginner',
          estimatedMinutes: 60,
          description: 'Official guides to frames, auto-layout, components, variables, and prototyping in Figma.',
          isVerifiedSource: true,
        },
      ])
      .onConflictDoNothing();
  }

  const [{ value: oppCount }] = await db.select({ value: count() }).from(opportunities);
  if (oppCount === 0) {
    await db
      .insert(opportunities)
      .values([
        {
          title: 'Google Summer of Code (GSoC)',
          organization: 'Google Open Source',
          category: 'Open Source',
          description: 'Global mentorship program pairing university students and new open-source contributors with open-source organizations for coding projects.',
          eligibility: 'Students & new open-source contributors (18+), check annual timeline on official site.',
          deadline: 'Annual Spring Application Window (see official timeline)',
          sourceName: 'summerofcode.withgoogle.com',
          officialUrl: 'https://summerofcode.withgoogle.com/',
          lastVerifiedAt: '2026-12-01',
          isVerifiedListing: true,
        },
        {
          title: 'Major League Hacking (MLH) Hackathon Season & Fellowship',
          organization: 'Major League Hacking',
          category: 'Hackathon',
          description: 'Global student hackathon league and 12-week remote software engineering / open-source fellowship.',
          eligibility: 'High school & university students globally (check specific event/fellowship rules).',
          deadline: 'Rolling seasonal cohorts & weekly hackathons',
          sourceName: 'mlh.io',
          officialUrl: 'https://mlh.io/seasons/2026/events',
          lastVerifiedAt: '2026-12-01',
          isVerifiedListing: true,
        },
        {
          title: 'GitHub Education Student Developer Pack',
          organization: 'GitHub Education',
          category: 'Student Program',
          description: 'Free developer tools, cloud credits, domains, and learning access for verified students.',
          eligibility: 'Enrolled students (13+) with verifiable school email or student ID.',
          deadline: 'Open year-round',
          sourceName: 'education.github.com',
          officialUrl: 'https://education.github.com/pack',
          lastVerifiedAt: '2026-12-01',
          isVerifiedListing: true,
        },
        {
          title: 'Kaggle Competitions',
          organization: 'Kaggle',
          category: 'Competition',
          description: 'Data science and machine learning competitions ranging from beginner playground challenges to research benchmarks.',
          eligibility: 'Open globally to learners, students, and practitioners.',
          deadline: 'Ongoing & rolling competition schedules',
          sourceName: 'kaggle.com',
          officialUrl: 'https://www.kaggle.com/competitions',
          lastVerifiedAt: '2026-12-01',
          isVerifiedListing: true,
        },
        {
          title: 'LFX Mentorship Program',
          organization: 'The Linux Foundation',
          category: 'Open Source',
          description: 'Structured mentorship opportunities contributing to Cloud Native, Linux, and open-source infrastructure projects.',
          eligibility: 'Aspiring open-source developers globally; check per-project prerequisites.',
          deadline: 'Spring, Summer, and Fall mentorship terms',
          sourceName: 'mentorship.lfx.linuxfoundation.org',
          officialUrl: 'https://mentorship.lfx.linuxfoundation.org/',
          lastVerifiedAt: '2026-12-01',
          isVerifiedListing: true,
        },
        {
          title: 'Google Developer Groups on Campus',
          organization: 'Google Developers',
          category: 'Community',
          description: 'University-based peer-to-peer developer communities hosting workshops, study jams, and Solution Challenges.',
          eligibility: 'College and university students interested in developer technologies.',
          deadline: 'Open year-round across participating campuses',
          sourceName: 'developers.google.com',
          officialUrl: 'https://developers.google.com/community/gdg',
          lastVerifiedAt: '2026-12-01',
          isVerifiedListing: true,
        },
        {
          title: 'Google Careers — Student & Internships Portal',
          organization: 'Google',
          category: 'Internship Portal',
          description: 'Official portal for STEP internships, SWE internships, and university graduate roles when applications open by region.',
          eligibility: 'Enrolled university students; exact openings vary by region and season.',
          deadline: 'Seasonal openings — verify active listings on official portal',
          sourceName: 'buildyourfuture.withgoogle.com',
          officialUrl: 'https://buildyourfuture.withgoogle.com/programs',
          lastVerifiedAt: '2026-12-01',
          isVerifiedListing: true,
        },
        {
          title: 'Microsoft Imagine Cup & Student Hub',
          organization: 'Microsoft',
          category: 'Competition',
          description: 'Global student technology competition and learning community for building impactful software & AI solutions.',
          eligibility: 'Enrolled students (18+, or 16+ depending on region rules).',
          deadline: 'Annual competition cycle — check official rules',
          sourceName: 'imaginecup.microsoft.com',
          officialUrl: 'https://imaginecup.microsoft.com/',
          lastVerifiedAt: '2026-12-01',
          isVerifiedListing: true,
        },
      ])
      .onConflictDoNothing();
  }
}
