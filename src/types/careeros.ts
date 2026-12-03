export type AppRoute =
  | 'landing'
  | 'auth'
  | 'onboarding'
  | 'dashboard'
  | 'discover'
  | 'roadmap'
  | 'learn'
  | 'projects'
  | 'opportunities'
  | 'identity'
  | 'internships'
  | 'agent'
  | 'discipline'
  | 'notifications'
  | 'profile'
  | 'settings';

export interface Profile {
  id: string;
  uid: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  educationalStage: string;
  headline: string;
  bio: string;
  targetGoal: string;
  onboardingCompleted: boolean;
  xpPoints: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
}

export interface DiscoveryReport {
  summary: string;
  disclaimer: string;
  pathways: Array<{
    title: string;
    fitReason: string;
    requiredSkills: string[];
    beginnerStartingPoint: string;
    learningPath: string[];
    explorationIdeas: string[];
  }>;
}

export interface StudentPreferences {
  id: string;
  userId: string;
  weeklyStudyHours: number;
  preferredStudyTime: string;
  learningStyle: string;
  workStyle: string;
  targetTimelineMonths: number;
  experienceLevel: string;
  notificationsEnabled: boolean;
  discoveryReport: DiscoveryReport | null;
}

export interface StudentSkill {
  id: string;
  skillId: string;
  name: string;
  category: string;
  difficultyLevel: string;
  proficiencyLevel: string;
  progressPercent: number;
  lastPracticedAt: string | null;
}

export interface Roadmap {
  id: string;
  title: string;
  targetRole: string;
  experienceLevel: string;
  weeklyHours: number;
  estimatedWeeks: number;
  status: string;
}

export interface RoadmapMilestone {
  id: string;
  roadmapId: string;
  stage: string;
  weekNumber: number;
  title: string;
  description: string;
  dependencies: string[];
  estimatedHours: number;
  isCompleted: boolean;
  sortOrder: number;
}

export interface CareerTask {
  id: string;
  milestoneId: string | null;
  title: string;
  category: string;
  priority: string;
  dueDate: string | null;
  scheduledTime: string | null;
  isCompleted: boolean;
  xpReward: number;
}

export interface ProjectTask {
  id: string;
  projectId: string;
  title: string;
  description: string;
  isCompleted: boolean;
  sortOrder: number;
}

export interface Project {
  id: string;
  title: string;
  summary: string;
  difficulty: string;
  techStack: string[];
  githubUrl: string;
  liveUrl: string;
  status: string;
  isShowcased: boolean;
  aiReviewNotes: string;
  tasks: ProjectTask[];
}

export interface LearningResource {
  id: string;
  title: string;
  provider: string;
  url: string;
  resourceType: string;
  category: string;
  difficulty: string;
  estimatedMinutes: number;
  description: string;
  isVerifiedSource: boolean;
}

export interface Opportunity {
  id: string;
  title: string;
  organization: string;
  category: string;
  description: string;
  eligibility: string;
  deadline: string;
  sourceName: string;
  officialUrl: string;
  lastVerifiedAt: string;
  isVerifiedListing: boolean;
}

export interface ApplicationItem {
  id: string;
  opportunityId: string | null;
  companyName: string;
  roleTitle: string;
  opportunityType: string;
  status: string;
  appliedDate: string | null;
  nextStepDate: string | null;
  externalUrl: string;
  isExternalUnverified: boolean;
  notes: string;
}

export interface ResumeData {
  id: string;
  title: string;
  headline: string;
  bio: string;
  education: Array<{ school: string; degree: string; year: string; details: string }>;
  experience: Array<{ role: string; org: string; period: string; bullets: string[] }>;
  skillsList: string[];
  projectHighlights: Array<{ name: string; stack: string; summary: string; link: string }>;
  linkedinTips: string;
  githubTips: string;
  aiFeedback: string;
}

export interface FocusSession {
  id: string;
  topic: string;
  durationMinutes: number;
  completed: boolean;
  startedAt: string;
}

export interface HabitRecord {
  id: string;
  habitName: string;
  recordDate: string;
  completed: boolean;
  journalEntry: string;
  mood: string;
}

export interface Achievement {
  id: string;
  badgeKey: string;
  title: string;
  description: string;
  xpAwarded: number;
  earnedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: string;
  isRead: boolean;
  actionUrl: string;
  createdAt: string;
}

export interface CareerPathCatalogItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  requiredSkills: string[];
  starterSteps: string[];
  avgTimelineWeeks: number;
}

export interface WorkspaceData {
  profile: Profile;
  preferences: StudentPreferences | null;
  interests: Array<{ id: string; interestName: string; category: string; affinityScore: number }>;
  skills: StudentSkill[];
  roadmaps: Roadmap[];
  activeRoadmap: Roadmap | null;
  milestones: RoadmapMilestone[];
  tasks: CareerTask[];
  projects: Project[];
  applications: ApplicationItem[];
  focusSessions: FocusSession[];
  habitRecords: HabitRecord[];
  achievements: Achievement[];
  notifications: NotificationItem[];
  resume: ResumeData | null;
  catalog: {
    careerPaths: CareerPathCatalogItem[];
    skills: Array<{ id: string; name: string; category: string; description: string; difficultyLevel: string }>;
    learningResources: LearningResource[];
    learningProgress: Array<{ resourceId: string; status: string }>;
    opportunities: Opportunity[];
    savedOpportunityIds: string[];
  };
}
