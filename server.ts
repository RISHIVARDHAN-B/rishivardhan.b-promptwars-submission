import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { and, desc, eq } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  aiConversations,
  aiMessages,
  applications,
  focusSessions,
  habitRecords,
  learningProgress,
  notifications,
  profiles,
  projectTasks,
  projects,
  resumes,
  roadmapMilestones,
  roadmaps,
  savedOpportunities,
  studentPreferences,
  studentSkills,
  tasks,
} from './src/db/schema.ts';
import { ensureCatalogSeeded } from './src/db/seed.ts';
import {
  addStudentSkill,
  awardXpAndCheckStreak,
  getFullUserWorkspace,
  getOrCreateConversation,
  saveOnboardingData,
  searchCatalogWithQuery,
} from './src/db/queries.ts';
import { AuthRequest, requireAuth } from './src/middleware/auth.ts';
import {
  checkAiRateLimit,
  conductInterviewTurn,
  extractResumeFromPdfBase64,
  generateCareerDiscovery,
  generateLearningAssistance,
  generatePersonalizedRoadmap,
  generateProjectBlueprint,
  generateTextEmbedding,
  generateWeeklyDisciplineSummary,
  reviewProjectOrResume,
  runCareerAgentTurn,
} from './src/lib/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function sanitizeHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '8mb' }));

  // Public catalog endpoint for landing page previews
  app.get('/api/catalog/public', async (_req, res) => {
    try {
      await ensureCatalogSeeded();
      const paths = await db.query.careerPaths.findMany();
      const opps = await db.query.opportunities.findMany();
      res.json({ careerPaths: paths, opportunitiesCount: opps.length });
    } catch (error: any) {
      console.error('Public catalog fetch failed:', error);
      res.status(500).json({ error: error.message || 'Failed to load public catalog' });
    }
  });

  // Protected workspace hydration
  app.get('/api/workspace', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureCatalogSeeded();
      const workspace = await getFullUserWorkspace(req.profileId!);
      res.json(workspace);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to load workspace' });
    }
  });

  // Onboarding completion + AI initial roadmap
  app.post('/api/onboarding', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureCatalogSeeded();
      const userId = req.profileId!;
      const body = req.body || {};

      const fullName = String(body.fullName || req.user?.name || 'Student').slice(0, 120);
      const educationalStage = String(body.educationalStage || 'Undergraduate').slice(0, 80);
      const currentSkills = Array.isArray(body.currentSkills)
        ? body.currentSkills.map(String).slice(0, 20)
        : [];
      const interests = Array.isArray(body.interests)
        ? body.interests.map(String).slice(0, 20)
        : [];
      const targetGoal = String(body.targetGoal || 'Full Stack Developer').slice(0, 120);
      const weeklyStudyHours = Math.min(60, Math.max(1, Number(body.weeklyStudyHours) || 10));
      const preferredStudyTime = String(body.preferredStudyTime || 'Evening').slice(0, 40);
      const learningStyle = String(body.learningStyle || 'Hands-on Projects').slice(0, 80);
      const workStyle = String(body.workStyle || 'Collaborative & Structured').slice(0, 80);
      const experienceLevel = String(body.experienceLevel || 'Beginner').slice(0, 40);

      let generatedRoadmap = undefined;
      if (process.env.GEMINI_API_KEY && checkAiRateLimit(userId)) {
        try {
          generatedRoadmap = await generatePersonalizedRoadmap({
            targetRole: targetGoal,
            experienceLevel,
            weeklyHours: weeklyStudyHours,
            currentSkills,
            educationalStage,
          });
        } catch (aiErr) {
          console.warn('AI roadmap fallback used during onboarding:', aiErr);
        }
      }

      if (!generatedRoadmap) {
        generatedRoadmap = {
          title: `${targetGoal} Foundation Plan`,
          estimatedWeeks: Math.max(8, Math.round(160 / weeklyStudyHours)),
          milestones: [
            {
              stage: 'Foundation',
              weekNumber: 1,
              title: `Core Fundamentals for ${targetGoal}`,
              description: 'Establish daily study cadence and review core concepts and tooling.',
              dependencies: [],
              estimatedHours: weeklyStudyHours,
            },
            {
              stage: 'Core Skills',
              weekNumber: 3,
              title: 'Applied Practice & Exercises',
              description: 'Complete structured documentation modules and hands-on coding exercises.',
              dependencies: [`Core Fundamentals for ${targetGoal}`],
              estimatedHours: weeklyStudyHours * 2,
            },
            {
              stage: 'Project Build',
              weekNumber: 6,
              title: 'Portfolio Capstone Project',
              description: 'Architect and ship a practical project solving a real user workflow.',
              dependencies: ['Applied Practice & Exercises'],
              estimatedHours: weeklyStudyHours * 3,
            },
            {
              stage: 'Career Readiness',
              weekNumber: 10,
              title: 'Resume, GitHub & Mock Interviews',
              description: 'Polish portfolio case studies and complete technical + behavioral practice.',
              dependencies: ['Portfolio Capstone Project'],
              estimatedHours: weeklyStudyHours * 2,
            },
          ],
          starterTasks: [
            { title: `Explore official documentation for ${targetGoal}`, category: 'Learning', priority: 'High', xpReward: 30 },
            { title: 'Complete your first 25-minute Focus Session', category: 'Discipline', priority: 'High', xpReward: 25 },
            { title: 'Outline your first portfolio project idea', category: 'Project', priority: 'Medium', xpReward: 25 },
          ],
        };
      }

      const workspace = await saveOnboardingData(userId, {
        fullName,
        educationalStage,
        currentSkills,
        interests,
        targetGoal,
        weeklyStudyHours,
        preferredStudyTime,
        learningStyle,
        workStyle,
        experienceLevel,
        discoveryReport: body.discoveryReport || null,
        generatedRoadmap,
      });

      res.json(workspace);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Onboarding failed' });
    }
  });

  // Update Profile & Preferences (Settings)
  app.patch('/api/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const {
        fullName,
        educationalStage,
        headline,
        bio,
        targetGoal,
        weeklyStudyHours,
        preferredStudyTime,
        learningStyle,
        workStyle,
        experienceLevel,
        notificationsEnabled,
      } = req.body || {};

      await db
        .update(profiles)
        .set({
          ...(fullName !== undefined ? { fullName: String(fullName).slice(0, 120) } : {}),
          ...(educationalStage !== undefined ? { educationalStage: String(educationalStage).slice(0, 80) } : {}),
          ...(headline !== undefined ? { headline: String(headline).slice(0, 180) } : {}),
          ...(bio !== undefined ? { bio: String(bio).slice(0, 2000) } : {}),
          ...(targetGoal !== undefined ? { targetGoal: String(targetGoal).slice(0, 120) } : {}),
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, userId));

      await db
        .insert(studentPreferences)
        .values({
          userId,
          weeklyStudyHours: Number(weeklyStudyHours) || 10,
          preferredStudyTime: preferredStudyTime || 'Evening',
          learningStyle: learningStyle || 'Hands-on Projects',
          workStyle: workStyle || 'Collaborative & Structured',
          experienceLevel: experienceLevel || 'Beginner',
          notificationsEnabled: notificationsEnabled !== false,
        })
        .onConflictDoUpdate({
          target: studentPreferences.userId,
          set: {
            ...(weeklyStudyHours !== undefined
              ? { weeklyStudyHours: Math.min(60, Math.max(1, Number(weeklyStudyHours))) }
              : {}),
            ...(preferredStudyTime !== undefined ? { preferredStudyTime: String(preferredStudyTime) } : {}),
            ...(learningStyle !== undefined ? { learningStyle: String(learningStyle) } : {}),
            ...(workStyle !== undefined ? { workStyle: String(workStyle) } : {}),
            ...(experienceLevel !== undefined ? { experienceLevel: String(experienceLevel) } : {}),
            ...(notificationsEnabled !== undefined ? { notificationsEnabled: Boolean(notificationsEnabled) } : {}),
            updatedAt: new Date(),
          },
        });

      const workspace = await getFullUserWorkspace(userId);
      res.json(workspace);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to update profile' });
    }
  });

  // Account data deletion (GDPR/Privacy control)
  app.delete('/api/account', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      await db.delete(profiles).where(eq(profiles.id, userId));
      res.json({ deleted: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to delete account data' });
    }
  });

  // MODULE 01: AI Career Discovery
  app.post('/api/ai/discover', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      if (!checkAiRateLimit(userId)) {
        return res.status(429).json({ error: 'Rate limit reached. Please wait a minute before running another analysis.' });
      }
      const { educationalStage, interests, currentSkills, workStyle, learningStyle, enjoyedActivities, curiosityAreas } = req.body || {};
      const report = await generateCareerDiscovery({
        educationalStage: String(educationalStage || 'Undergraduate'),
        interests: Array.isArray(interests) ? interests.map(String) : [],
        currentSkills: Array.isArray(currentSkills) ? currentSkills.map(String) : [],
        workStyle: String(workStyle || 'Independent & Collaborative'),
        learningStyle: String(learningStyle || 'Hands-on Projects'),
        enjoyedActivities: String(enjoyedActivities || ''),
        curiosityAreas: String(curiosityAreas || ''),
      });

      await db
        .insert(studentPreferences)
        .values({ userId, discoveryReport: report as unknown as Record<string, unknown> })
        .onConflictDoUpdate({
          target: studentPreferences.userId,
          set: { discoveryReport: report as unknown as Record<string, unknown>, updatedAt: new Date() },
        });

      await awardXpAndCheckStreak(userId, 30, 'Completed AI Career Discovery Assessment');
      res.json(report);
    } catch (error: any) {
      console.error('Discovery AI failed:', error);
      res.status(500).json({ error: error.message || 'Career discovery analysis failed' });
    }
  });

  // MODULE 02: AI Roadmap Generation + CRUD
  app.post('/api/ai/roadmap', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      if (!checkAiRateLimit(userId)) {
        return res.status(429).json({ error: 'Rate limit reached. Please wait briefly.' });
      }
      const { targetRole, experienceLevel, weeklyHours, currentSkills, educationalStage } = req.body || {};
      if (!targetRole || typeof targetRole !== 'string') {
        return res.status(400).json({ error: 'Target career goal is required.' });
      }

      const generated = await generatePersonalizedRoadmap({
        targetRole: targetRole.trim(),
        experienceLevel: String(experienceLevel || 'Beginner'),
        weeklyHours: Math.min(60, Math.max(1, Number(weeklyHours) || 10)),
        currentSkills: Array.isArray(currentSkills) ? currentSkills.map(String) : [],
        educationalStage: String(educationalStage || 'Undergraduate'),
      });

      const [roadmap] = await db
        .insert(roadmaps)
        .values({
          userId,
          title: generated.title,
          targetRole: targetRole.trim(),
          experienceLevel: String(experienceLevel || 'Beginner'),
          weeklyHours: Math.min(60, Math.max(1, Number(weeklyHours) || 10)),
          estimatedWeeks: generated.estimatedWeeks,
          status: 'active',
        })
        .returning();

      const insertedMilestones =
        generated.milestones.length > 0
          ? await db
              .insert(roadmapMilestones)
              .values(
                generated.milestones.map((m, idx) => ({
                  roadmapId: roadmap.id,
                  stage: m.stage,
                  weekNumber: m.weekNumber,
                  title: m.title,
                  description: m.description,
                  dependencies: m.dependencies,
                  estimatedHours: m.estimatedHours,
                  sortOrder: idx,
                }))
              )
              .returning()
          : [];

      await db.update(profiles).set({ targetGoal: targetRole.trim(), updatedAt: new Date() }).where(eq(profiles.id, userId));
      await awardXpAndCheckStreak(userId, 40, `Generated roadmap for ${targetRole.trim()}`);

      res.json({ roadmap, milestones: insertedMilestones });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to generate roadmap' });
    }
  });

  app.post('/api/roadmaps/:roadmapId/milestones', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const roadmapId = String(req.params.roadmapId);
      const [rm] = await db
        .select()
        .from(roadmaps)
        .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.userId, userId)))
        .limit(1);
      if (!rm) return res.status(404).json({ error: 'Roadmap not found' });

      const { title, description, stage, weekNumber, estimatedHours } = req.body || {};
      if (!title) return res.status(400).json({ error: 'Milestone title is required' });

      const [milestone] = await db
        .insert(roadmapMilestones)
        .values({
          roadmapId: rm.id,
          title: String(title).slice(0, 180),
          description: String(description || ''),
          stage: String(stage || 'Custom'),
          weekNumber: Math.max(1, Number(weekNumber) || 1),
          estimatedHours: Math.max(1, Number(estimatedHours) || 6),
          sortOrder: 99,
        })
        .returning();

      res.json(milestone);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to add milestone' });
    }
  });

  app.patch('/api/milestones/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const id = String(req.params.id);
      const [existing] = await db
        .select({ milestone: roadmapMilestones, ownerId: roadmaps.userId })
        .from(roadmapMilestones)
        .innerJoin(roadmaps, eq(roadmapMilestones.roadmapId, roadmaps.id))
        .where(and(eq(roadmapMilestones.id, id), eq(roadmaps.userId, userId)))
        .limit(1);

      if (!existing) return res.status(404).json({ error: 'Milestone not found' });

      const { title, description, stage, weekNumber, estimatedHours, isCompleted } = req.body || {};
      const [updated] = await db
        .update(roadmapMilestones)
        .set({
          ...(title !== undefined ? { title: String(title) } : {}),
          ...(description !== undefined ? { description: String(description) } : {}),
          ...(stage !== undefined ? { stage: String(stage) } : {}),
          ...(weekNumber !== undefined ? { weekNumber: Number(weekNumber) } : {}),
          ...(estimatedHours !== undefined ? { estimatedHours: Number(estimatedHours) } : {}),
          ...(isCompleted !== undefined ? { isCompleted: Boolean(isCompleted) } : {}),
        })
        .where(eq(roadmapMilestones.id, id))
        .returning();

      if (isCompleted === true && !existing.milestone.isCompleted) {
        await awardXpAndCheckStreak(userId, 50, `Completed milestone: ${updated.title}`);
      }
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to update milestone' });
    }
  });

  app.delete('/api/milestones/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const id = String(req.params.id);
      const [existing] = await db
        .select({ id: roadmapMilestones.id })
        .from(roadmapMilestones)
        .innerJoin(roadmaps, eq(roadmapMilestones.roadmapId, roadmaps.id))
        .where(and(eq(roadmapMilestones.id, id), eq(roadmaps.userId, userId)))
        .limit(1);
      if (!existing) return res.status(404).json({ error: 'Milestone not found' });

      await db.delete(roadmapMilestones).where(eq(roadmapMilestones.id, id));
      res.json({ deleted: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to delete milestone' });
    }
  });

  // MODULE 03: Learn & Upskill + AI Learning Coach
  app.post('/api/skills', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const { name, category, proficiencyLevel } = req.body || {};
      if (!name) return res.status(400).json({ error: 'Skill name is required' });
      const created = await addStudentSkill(
        userId,
        String(name).trim(),
        String(category || 'Engineering'),
        String(proficiencyLevel || 'Beginner')
      );
      await awardXpAndCheckStreak(userId, 20, `Logged skill: ${String(name).trim()}`);
      res.json(created);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to add skill' });
    }
  });

  app.patch('/api/skills/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const id = String(req.params.id);
      const { progressPercent, proficiencyLevel } = req.body || {};
      const [updated] = await db
        .update(studentSkills)
        .set({
          ...(progressPercent !== undefined
            ? { progressPercent: Math.min(100, Math.max(0, Number(progressPercent))) }
            : {}),
          ...(proficiencyLevel !== undefined ? { proficiencyLevel: String(proficiencyLevel) } : {}),
          lastPracticedAt: new Date(),
        })
        .where(and(eq(studentSkills.id, id), eq(studentSkills.userId, userId)))
        .returning();
      if (!updated) return res.status(404).json({ error: 'Skill entry not found' });
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to update skill progress' });
    }
  });

  app.post('/api/learning/progress', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const { resourceId, status } = req.body || {};
      if (!resourceId) return res.status(400).json({ error: 'Resource ID required' });

      const [entry] = await db
        .insert(learningProgress)
        .values({
          userId,
          resourceId: String(resourceId),
          status: String(status || 'completed'),
          completedAt: status === 'completed' ? new Date() : null,
        })
        .onConflictDoUpdate({
          target: [learningProgress.userId, learningProgress.resourceId],
          set: {
            status: String(status || 'completed'),
            completedAt: status === 'completed' ? new Date() : null,
          },
        })
        .returning();

      if (status === 'completed') {
        await awardXpAndCheckStreak(userId, 30, 'Completed a curated learning resource');
      }
      res.json(entry);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to update learning progress' });
    }
  });

  app.post('/api/ai/learn', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      if (!checkAiRateLimit(userId)) {
        return res.status(429).json({ error: 'Rate limit reached. Please wait briefly.' });
      }
      const { mode, topic, context } = req.body || {};
      if (!topic) return res.status(400).json({ error: 'Topic is required' });
      const workspace = await getFullUserWorkspace(userId);
      const reply = await generateLearningAssistance({
        mode: mode || 'explain',
        topic: String(topic),
        context: String(context || ''),
        userSkills: workspace.skills.map((s) => s.name),
        targetRole: workspace.profile?.targetGoal || 'Software & Tech',
      });
      res.json({ reply });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to generate learning assistance' });
    }
  });

  // MODULE 04: Build & Showcase (Projects)
  app.post('/api/projects', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const { title, summary, difficulty, techStack, githubUrl, liveUrl, tasks: taskList } = req.body || {};
      if (!title) return res.status(400).json({ error: 'Project title is required' });

      const [project] = await db
        .insert(projects)
        .values({
          userId,
          title: String(title).slice(0, 160),
          summary: String(summary || ''),
          difficulty: String(difficulty || 'Intermediate'),
          techStack: Array.isArray(techStack) ? techStack.map(String) : [],
          githubUrl: sanitizeHttpUrl(githubUrl),
          liveUrl: sanitizeHttpUrl(liveUrl),
        })
        .returning();

      let createdTasks: any[] = [];
      if (Array.isArray(taskList) && taskList.length > 0) {
        createdTasks = await db
          .insert(projectTasks)
          .values(
            taskList.map((t: any, idx: number) => ({
              projectId: project.id,
              title: String(t.title || t).slice(0, 160),
              description: String(t.description || ''),
              sortOrder: idx,
            }))
          )
          .returning();
      }
      await awardXpAndCheckStreak(userId, 25, `Started project: ${project.title}`);
      res.json({ ...project, tasks: createdTasks });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to create project' });
    }
  });

  app.post('/api/ai/project-idea', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      if (!checkAiRateLimit(userId)) {
        return res.status(429).json({ error: 'Rate limit reached.' });
      }
      const { difficulty, interestArea } = req.body || {};
      const workspace = await getFullUserWorkspace(userId);
      const blueprint = await generateProjectBlueprint({
        targetRole: workspace.profile?.targetGoal || 'Full Stack Developer',
        skills: workspace.skills.map((s) => s.name),
        difficulty: String(difficulty || 'Intermediate'),
        interestArea: String(interestArea || ''),
      });
      res.json(blueprint);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to generate project blueprint' });
    }
  });

  app.patch('/api/projects/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const id = String(req.params.id);
      const { title, summary, status, githubUrl, liveUrl, isShowcased, aiReviewNotes } = req.body || {};
      const [updated] = await db
        .update(projects)
        .set({
          ...(title !== undefined ? { title: String(title) } : {}),
          ...(summary !== undefined ? { summary: String(summary) } : {}),
          ...(status !== undefined ? { status: String(status) } : {}),
          ...(githubUrl !== undefined ? { githubUrl: sanitizeHttpUrl(githubUrl) } : {}),
          ...(liveUrl !== undefined ? { liveUrl: sanitizeHttpUrl(liveUrl) } : {}),
          ...(isShowcased !== undefined ? { isShowcased: Boolean(isShowcased) } : {}),
          ...(aiReviewNotes !== undefined ? { aiReviewNotes: String(aiReviewNotes) } : {}),
          updatedAt: new Date(),
        })
        .where(and(eq(projects.id, id), eq(projects.userId, userId)))
        .returning();
      if (!updated) return res.status(404).json({ error: 'Project not found' });
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to update project' });
    }
  });

  app.post('/api/projects/:id/review', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      if (!checkAiRateLimit(userId)) return res.status(429).json({ error: 'Rate limit reached.' });
      const id = String(req.params.id);
      const [project] = await db
        .select()
        .from(projects)
        .where(and(eq(projects.id, id), eq(projects.userId, userId)))
        .limit(1);
      if (!project) return res.status(404).json({ error: 'Project not found' });

      const workspace = await getFullUserWorkspace(userId);
      const feedback = await reviewProjectOrResume({
        type: 'project',
        targetRole: workspace.profile?.targetGoal || 'Software Developer',
        payload: `Title: ${project.title}\nDifficulty: ${project.difficulty}\nTech Stack: ${project.techStack.join(', ')}\nDescription: ${project.summary}`,
      });

      const [updated] = await db
        .update(projects)
        .set({ aiReviewNotes: feedback, updatedAt: new Date() })
        .where(eq(projects.id, project.id))
        .returning();
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to review project' });
    }
  });

  app.patch('/api/project-tasks/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const id = String(req.params.id);
      const [existing] = await db
        .select({ task: projectTasks })
        .from(projectTasks)
        .innerJoin(projects, eq(projectTasks.projectId, projects.id))
        .where(and(eq(projectTasks.id, id), eq(projects.userId, userId)))
        .limit(1);
      if (!existing) return res.status(404).json({ error: 'Project task not found' });

      const [updated] = await db
        .update(projectTasks)
        .set({ isCompleted: Boolean(req.body?.isCompleted) })
        .where(eq(projectTasks.id, id))
        .returning();

      if (updated.isCompleted && !existing.task.isCompleted) {
        await awardXpAndCheckStreak(userId, 20, `Completed project step: ${updated.title}`);
      }
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to update project task' });
    }
  });

  app.delete('/api/projects/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      await db.delete(projects).where(and(eq(projects.id, String(req.params.id)), eq(projects.userId, userId)));
      res.json({ deleted: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to delete project' });
    }
  });

  // MODULE 05: Opportunities Bookmarking
  app.post('/api/opportunities/:id/toggle-save', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const opportunityId = String(req.params.id);
      const [existing] = await db
        .select()
        .from(savedOpportunities)
        .where(
          and(eq(savedOpportunities.userId, userId), eq(savedOpportunities.opportunityId, opportunityId))
        )
        .limit(1);

      if (existing) {
        await db.delete(savedOpportunities).where(eq(savedOpportunities.id, existing.id));
        return res.json({ saved: false });
      }
      await db.insert(savedOpportunities).values({ userId, opportunityId });
      res.json({ saved: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to bookmark opportunity' });
    }
  });

  // MODULE 06: Professional Identity & Resume Builder
  app.put('/api/resume', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const body = req.body || {};
      const [existing] = await db
        .select()
        .from(resumes)
        .where(eq(resumes.userId, userId))
        .orderBy(desc(resumes.updatedAt))
        .limit(1);

      const values = {
        title: String(body.title || 'Primary Career Resume'),
        headline: String(body.headline || ''),
        bio: String(body.bio || ''),
        education: Array.isArray(body.education) ? body.education : [],
        experience: Array.isArray(body.experience) ? body.experience : [],
        skillsList: Array.isArray(body.skillsList) ? body.skillsList : [],
        projectHighlights: Array.isArray(body.projectHighlights) ? body.projectHighlights : [],
        linkedinTips: String(body.linkedinTips || ''),
        githubTips: String(body.githubTips || ''),
        updatedAt: new Date(),
      };

      const saved = existing
        ? (await db.update(resumes).set(values).where(eq(resumes.id, existing.id)).returning())[0]
        : (await db.insert(resumes).values({ userId, ...values }).returning())[0];

      res.json(saved);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to save resume' });
    }
  });

  app.post('/api/ai/resume-review', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      if (!checkAiRateLimit(userId)) return res.status(429).json({ error: 'Rate limit reached.' });
      const { type, content } = req.body || {};
      const workspace = await getFullUserWorkspace(userId);
      const feedback = await reviewProjectOrResume({
        type: type === 'interview_intro' ? 'interview_intro' : 'resume',
        targetRole: workspace.profile?.targetGoal || 'Software Developer',
        payload: String(content || ''),
      });
      if (type !== 'interview_intro' && workspace.resume) {
        await db
          .update(resumes)
          .set({ aiFeedback: feedback, updatedAt: new Date() })
          .where(eq(resumes.id, workspace.resume.id));
      }
      res.json({ feedback });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to review resume' });
    }
  });

  app.post('/api/ai/resume-parse-pdf', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      if (!checkAiRateLimit(userId)) return res.status(429).json({ error: 'Rate limit reached.' });
      const { base64Pdf } = req.body || {};
      if (!base64Pdf || typeof base64Pdf !== 'string') {
        return res.status(400).json({ error: 'PDF content is required.' });
      }
      const parsed = await extractResumeFromPdfBase64(base64Pdf);
      res.json(parsed);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to extract resume PDF' });
    }
  });

  // MODULE 07: Applications & AI Mock Interviewer
  app.post('/api/applications', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const { companyName, roleTitle, opportunityType, status, appliedDate, nextStepDate, externalUrl, notes, opportunityId } =
        req.body || {};
      if (!companyName || !roleTitle) {
        return res.status(400).json({ error: 'Company/Organization and Role are required.' });
      }

      const [created] = await db
        .insert(applications)
        .values({
          userId,
          opportunityId: opportunityId || null,
          companyName: String(companyName).slice(0, 140),
          roleTitle: String(roleTitle).slice(0, 140),
          opportunityType: String(opportunityType || 'Internship'),
          status: String(status || 'Saved'),
          appliedDate: appliedDate ? String(appliedDate) : new Date().toISOString().slice(0, 10),
          nextStepDate: nextStepDate ? String(nextStepDate) : null,
          externalUrl: sanitizeHttpUrl(externalUrl),
          isExternalUnverified: !opportunityId,
          notes: String(notes || ''),
        })
        .returning();
      await awardXpAndCheckStreak(userId, 20, `Tracked opportunity: ${created.roleTitle} at ${created.companyName}`);
      res.json(created);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to save application' });
    }
  });

  app.patch('/api/applications/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const { status, nextStepDate, notes } = req.body || {};
      const [updated] = await db
        .update(applications)
        .set({
          ...(status !== undefined ? { status: String(status) } : {}),
          ...(nextStepDate !== undefined ? { nextStepDate: String(nextStepDate) } : {}),
          ...(notes !== undefined ? { notes: String(notes) } : {}),
          updatedAt: new Date(),
        })
        .where(and(eq(applications.id, String(req.params.id)), eq(applications.userId, userId)))
        .returning();
      if (!updated) return res.status(404).json({ error: 'Application not found' });
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to update application' });
    }
  });

  app.delete('/api/applications/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      await db
        .delete(applications)
        .where(and(eq(applications.id, String(req.params.id)), eq(applications.userId, userId)));
      res.json({ deleted: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to delete application' });
    }
  });

  app.post('/api/ai/interview', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      if (!checkAiRateLimit(userId)) return res.status(429).json({ error: 'Rate limit reached.' });
      const { interviewType, history, latestAnswer } = req.body || {};
      const workspace = await getFullUserWorkspace(userId);
      const turn = await conductInterviewTurn({
        interviewType: interviewType || 'technical',
        targetRole: workspace.profile?.targetGoal || 'Software Engineer',
        experienceLevel: workspace.preferences?.experienceLevel || 'Beginner',
        history: Array.isArray(history) ? history : [],
        latestAnswer: latestAnswer ? String(latestAnswer) : undefined,
      });
      if (latestAnswer) {
        await awardXpAndCheckStreak(userId, 20, 'Completed mock interview practice question');
      }
      res.json(turn);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to run mock interview' });
    }
  });

  // MODULE 08: AI Career Agent (with tool calling & persistent conversation)
  app.get('/api/agent/conversation', requireAuth, async (req: AuthRequest, res) => {
    try {
      const data = await getOrCreateConversation(
        req.profileId!,
        typeof req.query.conversationId === 'string' ? req.query.conversationId : undefined
      );
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to load chat history' });
    }
  });

  app.post('/api/agent/chat', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      if (!checkAiRateLimit(userId)) {
        return res.status(429).json({ error: 'Rate limit reached. Please wait a moment.' });
      }
      const { message, conversationId, reset } = req.body || {};
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Message is required' });
      }

      let activeConvId = conversationId;
      if (reset) {
        const [newConv] = await db
          .insert(aiConversations)
          .values({ userId, title: message.slice(0, 50), contextType: 'agent' })
          .returning();
        activeConvId = newConv.id;
      }

      const { conversation, messages } = await getOrCreateConversation(userId, activeConvId);
      await db.insert(aiMessages).values({
        conversationId: conversation.id,
        role: 'user',
        content: message.trim(),
      });

      const workspace = await getFullUserWorkspace(userId);
      const completedTasksCount = workspace.tasks.filter((t) => t.isCompleted).length;
      const contextSummary = [
        `Name: ${workspace.profile?.fullName}`,
        `Educational Stage: ${workspace.profile?.educationalStage}`,
        `Target Goal: ${workspace.profile?.targetGoal || 'Undecided'}`,
        `Study Hours/Week: ${workspace.preferences?.weeklyStudyHours || 10}`,
        `Current Skills: ${workspace.skills.map((s) => `${s.name} (${s.proficiencyLevel})`).join(', ') || 'None logged'}`,
        `Active Roadmap: ${workspace.activeRoadmap ? `${workspace.activeRoadmap.title} (${workspace.milestones.filter((m) => m.isCompleted).length}/${workspace.milestones.length} milestones done)` : 'None yet'}`,
        `Projects: ${workspace.projects.map((p) => `${p.title} [${p.status}]`).join(', ') || 'None yet'}`,
        `Tasks Completed: ${completedTasksCount}/${workspace.tasks.length} | Streak: ${workspace.profile?.currentStreak || 0} days | XP: ${workspace.profile?.xpPoints || 0}`,
      ].join('\n');

      const result = await runCareerAgentTurn({
        studentContextSummary: contextSummary,
        history: messages.slice(-12).map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          text: m.content,
        })),
        userMessage: message.trim(),
        executeTool: async (name, args) => {
          if (name === 'create_study_task') {
            const [createdTask] = await db
              .insert(tasks)
              .values({
                userId,
                title: String(args.title || 'Study session').slice(0, 160),
                category: String(args.category || 'Learning'),
                priority: String(args.priority || 'Medium'),
                dueDate: String(args.dueDate || new Date().toISOString().slice(0, 10)),
                xpReward: 25,
              })
              .returning();
            return { summary: `Added task "${createdTask.title}"`, taskId: createdTask.id };
          }
          if (name === 'search_learning_catalog') {
            const q = String(args.query || '');
            const embedding = await generateTextEmbedding(q);
            const found = await searchCatalogWithQuery(q, embedding);
            return {
              summary: `Found ${found.resources.length} verified resources and ${found.opportunities.length} opportunities`,
              ...found,
            };
          }
          if (name === 'create_project_draft') {
            const [createdProj] = await db
              .insert(projects)
              .values({
                userId,
                title: String(args.title || 'New Portfolio Project'),
                summary: String(args.summary || ''),
                difficulty: String(args.difficulty || 'Intermediate'),
                techStack: Array.isArray(args.techStack) ? args.techStack.map(String) : [],
                status: 'Planned',
              })
              .returning();
            return { summary: `Created project "${createdProj.title}"`, projectId: createdProj.id };
          }
          if (name === 'update_career_goal') {
            const nextGoal = String(args.targetGoal || '').slice(0, 120);
            if (nextGoal) {
              await db
                .update(profiles)
                .set({ targetGoal: nextGoal, updatedAt: new Date() })
                .where(eq(profiles.id, userId));
            }
            return { summary: `Updated target career goal to ${nextGoal}` };
          }
          return { summary: 'Unknown tool' };
        },
      });

      const [savedReply] = await db
        .insert(aiMessages)
        .values({
          conversationId: conversation.id,
          role: 'assistant',
          content: result.reply,
          toolCalls: result.toolCalls,
        })
        .returning();

      await db
        .update(aiConversations)
        .set({ updatedAt: new Date() })
        .where(eq(aiConversations.id, conversation.id));

      res.json({
        conversationId: conversation.id,
        message: savedReply,
        toolCalls: result.toolCalls,
      });
    } catch (error: any) {
      console.error('AI Agent error:', error);
      res.status(500).json({ error: error.message || 'AI Career Agent could not respond' });
    }
  });

  // DISCIPLINE ENGINE: Tasks, Focus Sessions, Habits, Journal, Weekly AI Summary
  app.post('/api/tasks', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const { title, category, priority, dueDate, scheduledTime, milestoneId } = req.body || {};
      if (!title) return res.status(400).json({ error: 'Task title is required' });
      const [created] = await db
        .insert(tasks)
        .values({
          userId,
          milestoneId: milestoneId || null,
          title: String(title).slice(0, 180),
          category: String(category || 'Learning'),
          priority: String(priority || 'Medium'),
          dueDate: dueDate ? String(dueDate) : new Date().toISOString().slice(0, 10),
          scheduledTime: scheduledTime ? String(scheduledTime) : null,
          xpReward: priority === 'High' ? 35 : 25,
        })
        .returning();
      res.json(created);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to create task' });
    }
  });

  app.patch('/api/tasks/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const id = String(req.params.id);
      const [existing] = await db
        .select()
        .from(tasks)
        .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
        .limit(1);
      if (!existing) return res.status(404).json({ error: 'Task not found' });

      const nextCompleted =
        req.body?.isCompleted !== undefined ? Boolean(req.body.isCompleted) : existing.isCompleted;

      const [updated] = await db
        .update(tasks)
        .set({
          isCompleted: nextCompleted,
          completedAt: nextCompleted ? new Date() : null,
          ...(req.body?.title !== undefined ? { title: String(req.body.title) } : {}),
          ...(req.body?.priority !== undefined ? { priority: String(req.body.priority) } : {}),
          ...(req.body?.scheduledTime !== undefined ? { scheduledTime: String(req.body.scheduledTime) } : {}),
        })
        .where(eq(tasks.id, id))
        .returning();

      if (nextCompleted && !existing.isCompleted) {
        await awardXpAndCheckStreak(userId, existing.xpReward || 25, `Completed task: ${existing.title}`);
      }
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to update task' });
    }
  });

  app.delete('/api/tasks/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      await db.delete(tasks).where(and(eq(tasks.id, String(req.params.id)), eq(tasks.userId, userId)));
      res.json({ deleted: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to delete task' });
    }
  });

  app.post('/api/focus-sessions', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const { topic, durationMinutes, taskId } = req.body || {};
      const mins = Math.min(180, Math.max(5, Number(durationMinutes) || 25));
      const [session] = await db
        .insert(focusSessions)
        .values({
          userId,
          taskId: taskId || null,
          topic: String(topic || 'Deep Focus Study').slice(0, 140),
          durationMinutes: mins,
          completed: true,
        })
        .returning();

      const xp = Math.max(15, Math.round(mins * 1.2));
      await awardXpAndCheckStreak(userId, xp, `Completed ${mins}-minute focus session: ${session.topic}`);
      res.json(session);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to log focus session' });
    }
  });

  app.post('/api/habits', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      const { habitName, journalEntry, mood, recordDate } = req.body || {};
      if (!habitName) return res.status(400).json({ error: 'Habit name is required' });
      const [record] = await db
        .insert(habitRecords)
        .values({
          userId,
          habitName: String(habitName).slice(0, 120),
          recordDate: String(recordDate || new Date().toISOString().slice(0, 10)),
          completed: true,
          journalEntry: String(journalEntry || ''),
          mood: String(mood || 'Focused'),
        })
        .returning();

      await awardXpAndCheckStreak(userId, 20, `Logged daily habit: ${record.habitName}`);
      res.json(record);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to log habit' });
    }
  });

  app.post('/api/ai/weekly-summary', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userId = req.profileId!;
      if (!checkAiRateLimit(userId)) return res.status(429).json({ error: 'Rate limit reached.' });
      const workspace = await getFullUserWorkspace(userId);
      const summary = await generateWeeklyDisciplineSummary({
        fullName: workspace.profile?.fullName || 'Student',
        targetGoal: workspace.profile?.targetGoal || 'Career Clarity',
        completedTasks: workspace.tasks.filter((t) => t.isCompleted).length,
        totalTasks: workspace.tasks.length,
        focusMinutes: workspace.focusSessions.reduce((acc, s) => acc + s.durationMinutes, 0),
        habitLogs: workspace.habitRecords.length,
        currentStreak: workspace.profile?.currentStreak || 0,
      });
      res.json({ summary });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to generate weekly reflection' });
    }
  });

  // Notifications
  app.patch('/api/notifications/read-all', requireAuth, async (req: AuthRequest, res) => {
    try {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.userId, req.profileId!));
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to mark notifications read' });
    }
  });

  // Vite / Static Asset Serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerOS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CareerOS server:', err);
  process.exit(1);
});
