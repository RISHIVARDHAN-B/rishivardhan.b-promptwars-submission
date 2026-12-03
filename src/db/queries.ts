import { db } from './index.ts';
import {
  achievements,
  aiConversations,
  aiMessages,
  applications,
  careerInterests,
  careerPaths,
  focusSessions,
  habitRecords,
  learningProgress,
  learningResources,
  notifications,
  opportunities,
  profiles,
  projectTasks,
  projects,
  resumes,
  roadmapMilestones,
  roadmaps,
  savedOpportunities,
  skills,
  studentPreferences,
  studentSkills,
  tasks,
} from './schema.ts';
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';

function wrapDbError(message: string, error: unknown): never {
  console.error(message, error);
  throw new Error(message, { cause: error });
}

export async function awardXpAndCheckStreak(userId: string, xpDelta: number, reasonTitle?: string) {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

    const [profile] = await db.select().from(profiles).where(eq(profiles.id, userId)).limit(1);
    if (!profile) return null;

    let newStreak = profile.currentStreak;
    if (profile.lastActiveDate === today) {
      newStreak = Math.max(1, profile.currentStreak);
    } else if (profile.lastActiveDate === yesterday) {
      newStreak = profile.currentStreak + 1;
    } else {
      // Supportive reset / fresh start rather than punitive penalty
      newStreak = 1;
    }

    const longestStreak = Math.max(profile.longestStreak, newStreak);
    const newXp = Math.max(0, profile.xpPoints + xpDelta);

    const [updated] = await db
      .update(profiles)
      .set({
        xpPoints: newXp,
        currentStreak: newStreak,
        longestStreak,
        lastActiveDate: today,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, userId))
      .returning();

    // Award milestone badges safely with onConflictDoNothing
    if (newXp >= 100) {
      await db
        .insert(achievements)
        .values({
          userId,
          badgeKey: 'first_100_xp',
          title: 'Momentum Spark',
          description: 'Earned your first 100 XP through focused career actions.',
          xpAwarded: 25,
        })
        .onConflictDoNothing();
    }
    if (newStreak >= 3) {
      await db
        .insert(achievements)
        .values({
          userId,
          badgeKey: 'streak_3_days',
          title: 'Steady Builder',
          description: 'Showed up for 3 consecutive days of intentional growth.',
          xpAwarded: 50,
        })
        .onConflictDoNothing();
    }
    if (reasonTitle) {
      await db.insert(notifications).values({
        userId,
        title: `+${xpDelta} XP Earned`,
        message: reasonTitle,
        category: 'milestone',
        actionUrl: 'discipline',
      });
    }

    return updated;
  } catch (error) {
    wrapDbError('Failed to update XP and consistency streak.', error);
  }
}

export async function getFullUserWorkspace(userId: string) {
  try {
    const [profile] = await db.select().from(profiles).where(eq(profiles.id, userId)).limit(1);
    const [prefs] = await db
      .select()
      .from(studentPreferences)
      .where(eq(studentPreferences.userId, userId))
      .limit(1);
    const interests = await db
      .select()
      .from(careerInterests)
      .where(eq(careerInterests.userId, userId));
    const userSkillRows = await db
      .select({
        id: studentSkills.id,
        skillId: skills.id,
        name: skills.name,
        category: skills.category,
        difficultyLevel: skills.difficultyLevel,
        proficiencyLevel: studentSkills.proficiencyLevel,
        progressPercent: studentSkills.progressPercent,
        lastPracticedAt: studentSkills.lastPracticedAt,
      })
      .from(studentSkills)
      .innerJoin(skills, eq(studentSkills.skillId, skills.id))
      .where(eq(studentSkills.userId, userId));

    const userRoadmaps = await db
      .select()
      .from(roadmaps)
      .where(eq(roadmaps.userId, userId))
      .orderBy(desc(roadmaps.createdAt));

    const activeRoadmap = userRoadmaps[0] || null;
    const milestones = activeRoadmap
      ? await db
          .select()
          .from(roadmapMilestones)
          .where(eq(roadmapMilestones.roadmapId, activeRoadmap.id))
          .orderBy(roadmapMilestones.sortOrder)
      : [];

    const userTasks = await db
      .select()
      .from(tasks)
      .where(eq(tasks.userId, userId))
      .orderBy(tasks.isCompleted, desc(tasks.createdAt));

    const userProjects = await db
      .select()
      .from(projects)
      .where(eq(projects.userId, userId))
      .orderBy(desc(projects.updatedAt));

    const allProjectTasks =
      userProjects.length > 0
        ? await db
            .select()
            .from(projectTasks)
            .where(
              or(...userProjects.map((p) => eq(projectTasks.projectId, p.id)))
            )
            .orderBy(projectTasks.sortOrder)
        : [];

    const userApps = await db
      .select()
      .from(applications)
      .where(eq(applications.userId, userId))
      .orderBy(desc(applications.updatedAt));

    const userFocus = await db
      .select()
      .from(focusSessions)
      .where(eq(focusSessions.userId, userId))
      .orderBy(desc(focusSessions.startedAt))
      .limit(50);

    const userHabits = await db
      .select()
      .from(habitRecords)
      .where(eq(habitRecords.userId, userId))
      .orderBy(desc(habitRecords.createdAt))
      .limit(60);

    const userAchievements = await db
      .select()
      .from(achievements)
      .where(eq(achievements.userId, userId))
      .orderBy(desc(achievements.earnedAt));

    const userNotifications = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(30);

    const [userResume] = await db
      .select()
      .from(resumes)
      .where(eq(resumes.userId, userId))
      .orderBy(desc(resumes.updatedAt))
      .limit(1);

    const catalogPaths = await db.select().from(careerPaths);
    const catalogSkills = await db.select().from(skills);
    const catalogResources = await db.select().from(learningResources);
    const userLearnProgress = await db
      .select()
      .from(learningProgress)
      .where(eq(learningProgress.userId, userId));

    const catalogOpportunities = await db.select().from(opportunities);
    const userSavedOpps = await db
      .select()
      .from(savedOpportunities)
      .where(eq(savedOpportunities.userId, userId));

    return {
      profile,
      preferences: prefs || null,
      interests,
      skills: userSkillRows,
      roadmaps: userRoadmaps,
      activeRoadmap,
      milestones,
      tasks: userTasks,
      projects: userProjects.map((p) => ({
        ...p,
        tasks: allProjectTasks.filter((t) => t.projectId === p.id),
      })),
      applications: userApps,
      focusSessions: userFocus,
      habitRecords: userHabits,
      achievements: userAchievements,
      notifications: userNotifications,
      resume: userResume || null,
      catalog: {
        careerPaths: catalogPaths,
        skills: catalogSkills,
        learningResources: catalogResources,
        learningProgress: userLearnProgress,
        opportunities: catalogOpportunities,
        savedOpportunityIds: userSavedOpps.map((s) => s.opportunityId),
      },
    };
  } catch (error) {
    wrapDbError('Failed to fetch CareerOS workspace.', error);
  }
}

export async function searchCatalogWithQuery(queryText: string, queryEmbedding: number[] | null) {
  try {
    if (queryEmbedding && queryEmbedding.length === 768) {
      const vectorLiteral = `[${queryEmbedding.join(',')}]`;
      const matchedResources = await db
        .select({
          id: learningResources.id,
          title: learningResources.title,
          provider: learningResources.provider,
          url: learningResources.url,
          category: learningResources.category,
          difficulty: learningResources.difficulty,
        })
        .from(learningResources)
        .orderBy(
          sql`CASE WHEN ${learningResources.embedding} IS NOT NULL THEN ${learningResources.embedding} <=> ${vectorLiteral}::vector ELSE 1 END`
        )
        .limit(4);

      const matchedOpps = await db
        .select({
          id: opportunities.id,
          title: opportunities.title,
          organization: opportunities.organization,
          category: opportunities.category,
          officialUrl: opportunities.officialUrl,
        })
        .from(opportunities)
        .limit(3);

      return { resources: matchedResources, opportunities: matchedOpps };
    }

    const pattern = `%${queryText}%`;
    const matchedResources = await db
      .select({
        id: learningResources.id,
        title: learningResources.title,
        provider: learningResources.provider,
        url: learningResources.url,
        category: learningResources.category,
        difficulty: learningResources.difficulty,
      })
      .from(learningResources)
      .where(
        or(
          ilike(learningResources.title, pattern),
          ilike(learningResources.category, pattern),
          ilike(learningResources.description, pattern)
        )
      )
      .limit(4);

    const matchedOpps = await db
      .select({
        id: opportunities.id,
        title: opportunities.title,
        organization: opportunities.organization,
        category: opportunities.category,
        officialUrl: opportunities.officialUrl,
      })
      .from(opportunities)
      .where(
        or(
          ilike(opportunities.title, pattern),
          ilike(opportunities.category, pattern),
          ilike(opportunities.description, pattern)
        )
      )
      .limit(3);

    return { resources: matchedResources, opportunities: matchedOpps };
  } catch (error) {
    wrapDbError('Failed to search learning catalog.', error);
  }
}

export async function saveOnboardingData(
  userId: string,
  payload: {
    fullName: string;
    educationalStage: string;
    currentSkills: string[];
    interests: string[];
    targetGoal: string;
    weeklyStudyHours: number;
    preferredStudyTime: string;
    learningStyle: string;
    workStyle: string;
    experienceLevel: string;
    discoveryReport?: Record<string, unknown>;
    generatedRoadmap?: {
      title: string;
      estimatedWeeks: number;
      milestones: Array<{
        stage: string;
        weekNumber: number;
        title: string;
        description: string;
        dependencies: string[];
        estimatedHours: number;
      }>;
      starterTasks: Array<{
        title: string;
        category: string;
        priority: string;
        xpReward: number;
      }>;
    };
  }
) {
  try {
    await db
      .update(profiles)
      .set({
        fullName: payload.fullName.trim() || 'Student',
        educationalStage: payload.educationalStage,
        targetGoal: payload.targetGoal,
        headline: `${payload.educationalStage} · Aspiring ${payload.targetGoal}`,
        onboardingCompleted: true,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, userId));

    await db
      .insert(studentPreferences)
      .values({
        userId,
        weeklyStudyHours: payload.weeklyStudyHours,
        preferredStudyTime: payload.preferredStudyTime,
        learningStyle: payload.learningStyle,
        workStyle: payload.workStyle,
        experienceLevel: payload.experienceLevel,
        discoveryReport: payload.discoveryReport || null,
      })
      .onConflictDoUpdate({
        target: studentPreferences.userId,
        set: {
          weeklyStudyHours: payload.weeklyStudyHours,
          preferredStudyTime: payload.preferredStudyTime,
          learningStyle: payload.learningStyle,
          workStyle: payload.workStyle,
          experienceLevel: payload.experienceLevel,
          discoveryReport: payload.discoveryReport || null,
          updatedAt: new Date(),
        },
      });

    // Replace career interests
    await db.delete(careerInterests).where(eq(careerInterests.userId, userId));
    if (payload.interests.length > 0) {
      await db.insert(careerInterests).values(
        payload.interests.map((interestName) => ({
          userId,
          interestName,
          category: 'Interest',
          affinityScore: 85,
        }))
      );
    }

    // Link or create selected skills
    for (const skillName of payload.currentSkills) {
      const cleanName = skillName.trim();
      if (!cleanName) continue;
      const [existingSkill] = await db
        .select()
        .from(skills)
        .where(eq(skills.name, cleanName))
        .limit(1);
      let skillId = existingSkill?.id;
      if (!skillId) {
        const [created] = await db
          .insert(skills)
          .values({ name: cleanName, category: 'General', difficultyLevel: 'Beginner' })
          .onConflictDoNothing()
          .returning();
        skillId = created?.id;
      }
      if (skillId) {
        await db
          .insert(studentSkills)
          .values({
            userId,
            skillId,
            proficiencyLevel: payload.experienceLevel,
            progressPercent: payload.experienceLevel === 'Intermediate' ? 50 : 25,
          })
          .onConflictDoNothing();
      }
    }

    // Create initial roadmap & starter tasks
    if (payload.generatedRoadmap) {
      const [roadmap] = await db
        .insert(roadmaps)
        .values({
          userId,
          title: payload.generatedRoadmap.title,
          targetRole: payload.targetGoal,
          experienceLevel: payload.experienceLevel,
          weeklyHours: payload.weeklyStudyHours,
          estimatedWeeks: payload.generatedRoadmap.estimatedWeeks,
          status: 'active',
        })
        .returning();

      if (payload.generatedRoadmap.milestones.length > 0) {
        await db.insert(roadmapMilestones).values(
          payload.generatedRoadmap.milestones.map((m, idx) => ({
            roadmapId: roadmap.id,
            stage: m.stage,
            weekNumber: m.weekNumber,
            title: m.title,
            description: m.description,
            dependencies: m.dependencies,
            estimatedHours: m.estimatedHours,
            sortOrder: idx,
          }))
        );
      }

      const today = new Date().toISOString().slice(0, 10);
      if (payload.generatedRoadmap.starterTasks.length > 0) {
        await db.insert(tasks).values(
          payload.generatedRoadmap.starterTasks.map((t) => ({
            userId,
            title: t.title,
            category: t.category,
            priority: t.priority,
            dueDate: today,
            xpReward: t.xpReward || 25,
          }))
        );
      }
    }

    // Seed initial resume draft if none exists
    const existingResumes = await db
      .select()
      .from(resumes)
      .where(eq(resumes.userId, userId))
      .limit(1);
    if (existingResumes.length === 0) {
      await db.insert(resumes).values({
        userId,
        title: `${payload.fullName || 'Student'} — ${payload.targetGoal} Resume`,
        headline: `${payload.educationalStage} pursuing ${payload.targetGoal}`,
        bio: `Motivated ${payload.educationalStage.toLowerCase()} building practical skills in ${payload.currentSkills.slice(0, 4).join(', ') || payload.targetGoal}.`,
        skillsList: payload.currentSkills,
      });
    }

    // Welcome achievement & notification
    await db
      .insert(achievements)
      .values({
        userId,
        badgeKey: 'system_initialized',
        title: 'System Initialized',
        description: 'Completed CareerOS onboarding and generated your first personalized roadmap.',
        xpAwarded: 50,
      })
      .onConflictDoNothing();

    await awardXpAndCheckStreak(userId, 50, 'Welcome to CareerOS — Onboarding Complete');
    return await getFullUserWorkspace(userId);
  } catch (error) {
    wrapDbError('Failed to save onboarding configuration.', error);
  }
}

export async function addStudentSkill(userId: string, skillName: string, category: string, proficiencyLevel: string) {
  try {
    let [skill] = await db.select().from(skills).where(eq(skills.name, skillName)).limit(1);
    if (!skill) {
      const [inserted] = await db
        .insert(skills)
        .values({ name: skillName, category, difficultyLevel: proficiencyLevel })
        .returning();
      skill = inserted;
    }

    const progressMap: Record<string, number> = {
      Beginner: 25,
      Intermediate: 55,
      Advanced: 85,
    };

    const [studentSkill] = await db
      .insert(studentSkills)
      .values({
        userId,
        skillId: skill.id,
        proficiencyLevel,
        progressPercent: progressMap[proficiencyLevel] ?? 25,
        lastPracticedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [studentSkills.userId, studentSkills.skillId],
        set: {
          proficiencyLevel,
          progressPercent: progressMap[proficiencyLevel] ?? 25,
          lastPracticedAt: new Date(),
        },
      })
      .returning();

    return studentSkill;
  } catch (error) {
    wrapDbError('Failed to save student skill.', error);
  }
}

export async function getOrCreateConversation(userId: string, conversationId?: string) {
  try {
    if (conversationId) {
      const [existing] = await db
        .select()
        .from(aiConversations)
        .where(and(eq(aiConversations.id, conversationId), eq(aiConversations.userId, userId)))
        .limit(1);
      if (existing) {
        const msgs = await db
          .select()
          .from(aiMessages)
          .where(eq(aiMessages.conversationId, existing.id))
          .orderBy(aiMessages.createdAt);
        return { conversation: existing, messages: msgs };
      }
    }

    const existingList = await db
      .select()
      .from(aiConversations)
      .where(eq(aiConversations.userId, userId))
      .orderBy(desc(aiConversations.updatedAt))
      .limit(1);

    if (existingList.length > 0 && !conversationId) {
      const conv = existingList[0];
      const msgs = await db
        .select()
        .from(aiMessages)
        .where(eq(aiMessages.conversationId, conv.id))
        .orderBy(aiMessages.createdAt);
      return { conversation: conv, messages: msgs };
    }

    const [created] = await db
      .insert(aiConversations)
      .values({ userId, title: 'Career Strategy Session', contextType: 'agent' })
      .returning();
    return { conversation: created, messages: [] };
  } catch (error) {
    wrapDbError('Failed to load conversation.', error);
  }
}
