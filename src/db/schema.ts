import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  vector,
} from 'drizzle-orm/pg-core';

// 1. profiles
export const profiles = pgTable(
  'profiles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    fullName: text('full_name').notNull().default('Student'),
    avatarUrl: text('avatar_url'),
    educationalStage: text('educational_stage').default('Undergraduate'),
    headline: text('headline').default(''),
    bio: text('bio').default(''),
    targetGoal: text('target_goal').default(''),
    onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
    xpPoints: integer('xp_points').notNull().default(0),
    currentStreak: integer('current_streak').notNull().default(0),
    longestStreak: integer('longest_streak').notNull().default(0),
    lastActiveDate: text('last_active_date'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('profiles_uid_idx').on(table.uid)]
);

// 2. student_preferences
export const studentPreferences = pgTable(
  'student_preferences',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull()
      .unique(),
    weeklyStudyHours: integer('weekly_study_hours').notNull().default(10),
    preferredStudyTime: text('preferred_study_time').default('Evening'),
    learningStyle: text('learning_style').default('Hands-on Projects'),
    workStyle: text('work_style').default('Collaborative & Structured'),
    targetTimelineMonths: integer('target_timeline_months').notNull().default(6),
    experienceLevel: text('experience_level').default('Beginner'),
    notificationsEnabled: boolean('notifications_enabled').notNull().default(true),
    discoveryReport: jsonb('discovery_report').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('student_preferences_user_idx').on(table.userId)]
);

// 3. career_interests
export const careerInterests = pgTable(
  'career_interests',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    interestName: text('interest_name').notNull(),
    category: text('category').notNull().default('Technology'),
    affinityScore: integer('affinity_score').notNull().default(80),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('career_interests_user_idx').on(table.userId)]
);

// 4. skills
export const skills = pgTable('skills', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull().unique(),
  category: text('category').notNull(),
  description: text('description').notNull().default(''),
  difficultyLevel: text('difficulty_level').notNull().default('Beginner'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 5. student_skills
export const studentSkills = pgTable(
  'student_skills',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    skillId: uuid('skill_id')
      .references(() => skills.id, { onDelete: 'cascade' })
      .notNull(),
    proficiencyLevel: text('proficiency_level').notNull().default('Beginner'),
    progressPercent: integer('progress_percent').notNull().default(15),
    lastPracticedAt: timestamp('last_practiced_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('student_skills_user_idx').on(table.userId),
    uniqueIndex('student_skills_user_skill_idx').on(table.userId, table.skillId),
  ]
);

// 6. career_paths
export const careerPaths = pgTable('career_paths', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  requiredSkills: jsonb('required_skills').$type<string[]>().notNull().default([]),
  starterSteps: jsonb('starter_steps').$type<string[]>().notNull().default([]),
  avgTimelineWeeks: integer('avg_timeline_weeks').notNull().default(16),
  embedding: vector('embedding', { dimensions: 768 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 7. roadmaps
export const roadmaps = pgTable(
  'roadmaps',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    careerPathId: uuid('career_path_id').references(() => careerPaths.id, {
      onDelete: 'set null',
    }),
    title: text('title').notNull(),
    targetRole: text('target_role').notNull(),
    experienceLevel: text('experience_level').notNull().default('Beginner'),
    weeklyHours: integer('weekly_hours').notNull().default(10),
    estimatedWeeks: integer('estimated_weeks').notNull().default(12),
    status: text('status').notNull().default('active'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('roadmaps_user_idx').on(table.userId)]
);

// 8. roadmap_milestones
export const roadmapMilestones = pgTable(
  'roadmap_milestones',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    roadmapId: uuid('roadmap_id')
      .references(() => roadmaps.id, { onDelete: 'cascade' })
      .notNull(),
    stage: text('stage').notNull().default('Foundation'),
    weekNumber: integer('week_number').notNull().default(1),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    dependencies: jsonb('dependencies').$type<string[]>().notNull().default([]),
    estimatedHours: integer('estimated_hours').notNull().default(8),
    isCompleted: boolean('is_completed').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('roadmap_milestones_roadmap_idx').on(table.roadmapId)]
);

// 9. tasks
export const tasks = pgTable(
  'tasks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    milestoneId: uuid('milestone_id').references(() => roadmapMilestones.id, {
      onDelete: 'set null',
    }),
    title: text('title').notNull(),
    category: text('category').notNull().default('Learning'),
    priority: text('priority').notNull().default('Medium'),
    dueDate: text('due_date'),
    scheduledTime: text('scheduled_time'),
    isCompleted: boolean('is_completed').notNull().default(false),
    completedAt: timestamp('completed_at'),
    xpReward: integer('xp_reward').notNull().default(25),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('tasks_user_idx').on(table.userId)]
);

// 10. learning_resources
export const learningResources = pgTable('learning_resources', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: text('title').notNull(),
  provider: text('provider').notNull(),
  url: text('url').notNull().unique(),
  resourceType: text('resource_type').notNull().default('Documentation'),
  category: text('category').notNull(),
  difficulty: text('difficulty').notNull().default('Beginner'),
  estimatedMinutes: integer('estimated_minutes').notNull().default(45),
  description: text('description').notNull().default(''),
  isVerifiedSource: boolean('is_verified_source').notNull().default(true),
  embedding: vector('embedding', { dimensions: 768 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 11. learning_progress
export const learningProgress = pgTable(
  'learning_progress',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    resourceId: uuid('resource_id')
      .references(() => learningResources.id, { onDelete: 'cascade' })
      .notNull(),
    status: text('status').notNull().default('in_progress'),
    notes: text('notes').default(''),
    completedAt: timestamp('completed_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('learning_progress_user_idx').on(table.userId),
    uniqueIndex('learning_progress_user_res_idx').on(table.userId, table.resourceId),
  ]
);

// 12. projects
export const projects = pgTable(
  'projects',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    title: text('title').notNull(),
    summary: text('summary').notNull().default(''),
    difficulty: text('difficulty').notNull().default('Intermediate'),
    techStack: jsonb('tech_stack').$type<string[]>().notNull().default([]),
    githubUrl: text('github_url').default(''),
    liveUrl: text('live_url').default(''),
    status: text('status').notNull().default('In Progress'),
    isShowcased: boolean('is_showcased').notNull().default(false),
    aiReviewNotes: text('ai_review_notes').default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('projects_user_idx').on(table.userId)]
);

// 13. project_tasks
export const projectTasks = pgTable(
  'project_tasks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .references(() => projects.id, { onDelete: 'cascade' })
      .notNull(),
    title: text('title').notNull(),
    description: text('description').default(''),
    isCompleted: boolean('is_completed').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('project_tasks_project_idx').on(table.projectId)]
);

// 14. opportunities
export const opportunities = pgTable('opportunities', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: text('title').notNull(),
  organization: text('organization').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  eligibility: text('eligibility').notNull(),
  deadline: text('deadline').notNull().default('Rolling / Check Official Site'),
  sourceName: text('source_name').notNull(),
  officialUrl: text('official_url').notNull().unique(),
  lastVerifiedAt: text('last_verified_at').notNull(),
  isVerifiedListing: boolean('is_verified_listing').notNull().default(true),
  embedding: vector('embedding', { dimensions: 768 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 15. saved_opportunities
export const savedOpportunities = pgTable(
  'saved_opportunities',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    opportunityId: uuid('opportunity_id')
      .references(() => opportunities.id, { onDelete: 'cascade' })
      .notNull(),
    notes: text('notes').default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('saved_opportunities_user_idx').on(table.userId),
    uniqueIndex('saved_opportunities_unique_idx').on(table.userId, table.opportunityId),
  ]
);

// 16. applications
export const applications = pgTable(
  'applications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    opportunityId: uuid('opportunity_id').references(() => opportunities.id, {
      onDelete: 'set null',
    }),
    companyName: text('company_name').notNull(),
    roleTitle: text('role_title').notNull(),
    opportunityType: text('opportunity_type').notNull().default('Internship'),
    status: text('status').notNull().default('Saved'),
    appliedDate: text('applied_date'),
    nextStepDate: text('next_step_date'),
    externalUrl: text('external_url').default(''),
    isExternalUnverified: boolean('is_external_unverified').notNull().default(true),
    notes: text('notes').default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('applications_user_idx').on(table.userId)]
);

// 17. resumes
export const resumes = pgTable(
  'resumes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    title: text('title').notNull().default('Primary Career Resume'),
    headline: text('headline').notNull().default(''),
    bio: text('bio').notNull().default(''),
    education: jsonb('education')
      .$type<Array<{ school: string; degree: string; year: string; details: string }>>()
      .notNull()
      .default([]),
    experience: jsonb('experience')
      .$type<Array<{ role: string; org: string; period: string; bullets: string[] }>>()
      .notNull()
      .default([]),
    skillsList: jsonb('skills_list').$type<string[]>().notNull().default([]),
    projectHighlights: jsonb('project_highlights')
      .$type<Array<{ name: string; stack: string; summary: string; link: string }>>()
      .notNull()
      .default([]),
    linkedinTips: text('linkedin_tips').default(''),
    githubTips: text('github_tips').default(''),
    aiFeedback: text('ai_feedback').default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('resumes_user_idx').on(table.userId)]
);

// 18. focus_sessions
export const focusSessions = pgTable(
  'focus_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    topic: text('topic').notNull().default('Deep Study Session'),
    durationMinutes: integer('duration_minutes').notNull().default(25),
    completed: boolean('completed').notNull().default(true),
    startedAt: timestamp('started_at').defaultNow().notNull(),
    endedAt: timestamp('ended_at').defaultNow().notNull(),
  },
  (table) => [index('focus_sessions_user_idx').on(table.userId)]
);

// 19. habit_records
export const habitRecords = pgTable(
  'habit_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    habitName: text('habit_name').notNull(),
    recordDate: text('record_date').notNull(),
    completed: boolean('completed').notNull().default(true),
    journalEntry: text('journal_entry').default(''),
    mood: text('mood').default('Focused'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('habit_records_user_idx').on(table.userId)]
);

// 20. achievements
export const achievements = pgTable(
  'achievements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    badgeKey: text('badge_key').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    xpAwarded: integer('xp_awarded').notNull().default(50),
    earnedAt: timestamp('earned_at').defaultNow().notNull(),
  },
  (table) => [
    index('achievements_user_idx').on(table.userId),
    uniqueIndex('achievements_user_badge_idx').on(table.userId, table.badgeKey),
  ]
);

// 21. ai_conversations
export const aiConversations = pgTable(
  'ai_conversations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    title: text('title').notNull().default('Career Strategy Session'),
    contextType: text('context_type').notNull().default('agent'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('ai_conversations_user_idx').on(table.userId)]
);

// 22. ai_messages
export const aiMessages = pgTable(
  'ai_messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    conversationId: uuid('conversation_id')
      .references(() => aiConversations.id, { onDelete: 'cascade' })
      .notNull(),
    role: text('role').notNull(),
    content: text('content').notNull(),
    toolCalls: jsonb('tool_calls').$type<Array<{ name: string; resultSummary: string }>>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('ai_messages_conv_idx').on(table.conversationId)]
);

// 23. notifications
export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    title: text('title').notNull(),
    message: text('message').notNull(),
    category: text('category').notNull().default('system'),
    isRead: boolean('is_read').notNull().default(false),
    actionUrl: text('action_url').default('dashboard'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('notifications_user_idx').on(table.userId)]
);

// Relations
export const profilesRelations = relations(profiles, ({ one, many }) => ({
  preferences: one(studentPreferences, {
    fields: [profiles.id],
    references: [studentPreferences.userId],
  }),
  interests: many(careerInterests),
  studentSkills: many(studentSkills),
  roadmaps: many(roadmaps),
  tasks: many(tasks),
  projects: many(projects),
  applications: many(applications),
  resumes: many(resumes),
  focusSessions: many(focusSessions),
  habitRecords: many(habitRecords),
  achievements: many(achievements),
  conversations: many(aiConversations),
  notifications: many(notifications),
}));

export const roadmapsRelations = relations(roadmaps, ({ one, many }) => ({
  profile: one(profiles, {
    fields: [roadmaps.userId],
    references: [profiles.id],
  }),
  milestones: many(roadmapMilestones),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  profile: one(profiles, {
    fields: [projects.userId],
    references: [profiles.id],
  }),
  tasks: many(projectTasks),
}));

export const conversationsRelations = relations(aiConversations, ({ one, many }) => ({
  profile: one(profiles, {
    fields: [aiConversations.userId],
    references: [profiles.id],
  }),
  messages: many(aiMessages),
}));
