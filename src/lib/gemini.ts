import { FunctionDeclaration, GoogleGenAI, Type } from '@google/genai';

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Simple per-user sliding window rate limiter for AI endpoints
const aiRateMap = new Map<string, number[]>();
export function checkAiRateLimit(userId: string, maxRequests = 25, windowMs = 60_000): boolean {
  const now = Date.now();
  const timestamps = (aiRateMap.get(userId) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    return false;
  }
  timestamps.push(now);
  aiRateMap.set(userId, timestamps);
  return true;
}

export interface DiscoveryOutput {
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

export async function generateCareerDiscovery(input: {
  educationalStage: string;
  interests: string[];
  currentSkills: string[];
  workStyle: string;
  learningStyle: string;
  enjoyedActivities: string;
  curiosityAreas: string;
}): Promise<DiscoveryOutput> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Analyze this student's career discovery responses and suggest 3 well-reasoned career pathways.
Student profile:
- Educational Stage: ${input.educationalStage}
- Interests: ${input.interests.join(', ') || 'Exploring'}
- Current Skills: ${input.currentSkills.join(', ') || 'Beginner'}
- Preferred Work Style: ${input.workStyle}
- Preferred Learning Style: ${input.learningStyle}
- Activities they enjoy: ${input.enjoyedActivities || 'Building and problem solving'}
- Curiosity areas: ${input.curiosityAreas || 'Technology and creative problem solving'}`,
    config: {
      systemInstruction:
        'You are CareerOS Discovery Engine. Analyze interests, skills, and working style to suggest realistic, beginner-accessible career directions. Never claim to determine someone’s personality or future with certainty—frame suggestions thoughtfully as strong fits to explore.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          disclaimer: { type: Type.STRING },
          pathways: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                fitReason: { type: Type.STRING },
                requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                beginnerStartingPoint: { type: Type.STRING },
                learningPath: { type: Type.ARRAY, items: { type: Type.STRING } },
                explorationIdeas: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'title',
                'fitReason',
                'requiredSkills',
                'beginnerStartingPoint',
                'learningPath',
                'explorationIdeas',
              ],
            },
          },
        },
        required: ['summary', 'disclaimer', 'pathways'],
      },
    },
  });

  const text = (response.text || '{}').trim();
  return JSON.parse(text) as DiscoveryOutput;
}

export interface GeneratedRoadmap {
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
}

export async function generatePersonalizedRoadmap(input: {
  targetRole: string;
  experienceLevel: string;
  weeklyHours: number;
  currentSkills: string[];
  educationalStage: string;
}): Promise<GeneratedRoadmap> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Create a structured, realistic learning roadmap for:
- Target Career Goal: ${input.targetRole}
- Current Experience Level: ${input.experienceLevel}
- Educational Stage: ${input.educationalStage}
- Available Study Time: ${input.weeklyHours} hours/week
- Existing Skills: ${input.currentSkills.join(', ') || 'None yet'}

Generate 6-8 progressive milestones spanning Beginner Foundations, Intermediate Core Skills, Practical Projects, and Career Readiness. Also generate 4 actionable starter tasks for this week.`,
    config: {
      systemInstruction:
        'You are CareerOS Roadmap Architect. Convert career goals into structured, achievable weekly/monthly milestones calibrated strictly to the student’s current experience and available study hours.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          estimatedWeeks: { type: Type.INTEGER },
          milestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stage: { type: Type.STRING },
                weekNumber: { type: Type.INTEGER },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                dependencies: { type: Type.ARRAY, items: { type: Type.STRING } },
                estimatedHours: { type: Type.INTEGER },
              },
              required: ['stage', 'weekNumber', 'title', 'description', 'dependencies', 'estimatedHours'],
            },
          },
          starterTasks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                category: { type: Type.STRING },
                priority: { type: Type.STRING },
                xpReward: { type: Type.INTEGER },
              },
              required: ['title', 'category', 'priority', 'xpReward'],
            },
          },
        },
        required: ['title', 'estimatedWeeks', 'milestones', 'starterTasks'],
      },
    },
  });

  return JSON.parse((response.text || '{}').trim()) as GeneratedRoadmap;
}

export async function generateLearningAssistance(input: {
  mode: 'explain' | 'exercise' | 'debug' | 'revision' | 'next_steps';
  topic: string;
  context: string;
  userSkills: string[];
  targetRole: string;
}) {
  const ai = getClient();
  const modePrompts: Record<string, string> = {
    explain: `Explain the concept "${input.topic}" clearly for a student aiming for ${input.targetRole}. Use an intuitive mental model, concrete code/example, and common pitfalls.`,
    exercise: `Create 2 practical hands-on practice exercises / coding challenges for "${input.topic}" tailored to ${input.targetRole}. Include clear acceptance criteria and hints (without spoiling the full solution upfront).`,
    debug: `Help the student understand and fix this programming error or blocker related to "${input.topic}". Explain why it happens and how to fix it cleanly.`,
    revision: `Build a focused 7-day spaced-repetition revision plan for "${input.topic}" suited to someone pursuing ${input.targetRole}.`,
    next_steps: `Based on the student's current skills (${input.userSkills.join(', ') || 'Beginner'}) and target goal (${input.targetRole}), recommend what to learn next and a small practical project idea.`,
  };

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${modePrompts[input.mode] || modePrompts.explain}\n\nStudent context / code / question:\n${input.context || 'No extra notes provided.'}`,
    config: {
      systemInstruction:
        'You are CareerOS Learning Coach. Teach clearly with structured Markdown, practical examples, and accurate guidance. Never invent unverified course titles or fake external URLs.',
    },
  });

  return response.text || 'Unable to generate learning guidance right now.';
}

export async function generateProjectBlueprint(input: {
  targetRole: string;
  skills: string[];
  difficulty: string;
  interestArea?: string;
}) {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Generate a practical, portfolio-worthy project idea tailored to:
- Target Role: ${input.targetRole}
- Difficulty: ${input.difficulty}
- Current Skills: ${input.skills.join(', ') || 'HTML, CSS, JavaScript'}
- Interest Area: ${input.interestArea || 'Real-world student productivity or developer tools'}

Provide a clear title, concise summary, recommended tech stack (3-5 items), and 5 concrete development tasks in sequential build order.`,
    config: {
      systemInstruction:
        'You are CareerOS Project Architect. Suggest realistic, impressive, buildable projects that prove real engineering or design skills—avoid generic to-do lists.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
          tasks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ['title', 'description'],
            },
          },
        },
        required: ['title', 'summary', 'techStack', 'tasks'],
      },
    },
  });

  return JSON.parse((response.text || '{}').trim()) as {
    title: string;
    summary: string;
    techStack: string[];
    tasks: Array<{ title: string; description: string }>;
  };
}

export async function reviewProjectOrResume(input: {
  type: 'project' | 'resume' | 'interview_intro';
  payload: string;
  targetRole: string;
}) {
  const ai = getClient();
  const systemInstructions: Record<string, string> = {
    project:
      'Review this student project description and deliverables. Give actionable feedback on technical clarity, impact framing, and 3 concrete improvements. Never invent metrics or features the student did not build.',
    resume:
      'Review this student resume content for their target role. Suggest clearer action verbs, stronger project framing, LinkedIn/GitHub tips, and gaps to address. STRICT RULE: Never fabricate qualifications, work experience, certifications, or metrics.',
    interview_intro:
      'Help refine the student’s 60-second "Tell me about yourself" introduction using ONLY the real details they provided. Give an improved draft plus delivery tips.',
  };

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Target Role: ${input.targetRole}\n\nSubmitted Content:\n${input.payload}`,
    config: {
      systemInstruction: systemInstructions[input.type],
    },
  });

  return response.text || '';
}

export async function conductInterviewTurn(input: {
  interviewType: 'technical' | 'hr' | 'communication';
  targetRole: string;
  experienceLevel: string;
  history: Array<{ role: 'interviewer' | 'candidate'; text: string }>;
  latestAnswer?: string;
}) {
  const ai = getClient();
  const transcript = input.history
    .map((m) => `${m.role === 'interviewer' ? 'Interviewer' : 'Candidate'}: ${m.text}`)
    .join('\n');

  const prompt = input.latestAnswer
    ? `Interview Type: ${input.interviewType}
Target Role: ${input.targetRole}
Candidate Level: ${input.experienceLevel}

Conversation so far:
${transcript}

Candidate's latest answer:
${input.latestAnswer}

Provide:
1. Constructive, specific feedback on their answer (strengths, clarity, technical accuracy, and how to improve it).
2. A realistic follow-up or next interview question.`
    : `Start a simulated ${input.interviewType} interview for a ${input.experienceLevel} candidate targeting "${input.targetRole}".
Provide a brief warm welcome and ask Question 1 clearly.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are CareerOS Interview Coach. Run realistic, encouraging, structured mock interviews. Keep feedback specific, constructive, and actionable without guaranteeing job offers.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          feedback: { type: Type.STRING },
          improvedAnswerExample: { type: Type.STRING },
          nextQuestion: { type: Type.STRING },
        },
        required: ['feedback', 'improvedAnswerExample', 'nextQuestion'],
      },
    },
  });

  return JSON.parse((response.text || '{}').trim()) as {
    feedback: string;
    improvedAnswerExample: string;
    nextQuestion: string;
  };
}

export async function generateWeeklyDisciplineSummary(input: {
  fullName: string;
  targetGoal: string;
  completedTasks: number;
  totalTasks: number;
  focusMinutes: number;
  habitLogs: number;
  currentStreak: number;
}) {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Generate a supportive, practical weekly productivity & consistency reflection for ${input.fullName} (Goal: ${input.targetGoal || 'Career Growth'}):
- Tasks completed: ${input.completedTasks} / ${input.totalTasks}
- Deep focus minutes logged: ${input.focusMinutes}
- Habit & journal check-ins: ${input.habitLogs}
- Active consistency days: ${input.currentStreak}

Encourage healthy, sustainable consistency (never shame if numbers are low; offer a gentle restart plan and 2 concrete next-week focus tips).`,
    config: {
      systemInstruction:
        'You are CareerOS Discipline Coach. Be supportive, grounded, and practical. Celebrate progress without unhealthy hustle-culture pressure.',
    },
  });
  return response.text || '';
}

export async function generateTextEmbedding(text: string): Promise<number[] | null> {
  try {
    const ai = getClient();
    const res = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: [text],
    });
    const values = res.embeddings?.[0]?.values;
    if (!values || values.length === 0) return null;
    // Slice or pad to 768 dimensions for pgvector(768) consistency
    if (values.length === 768) return values;
    if (values.length > 768) return values.slice(0, 768);
    return [...values, ...new Array(768 - values.length).fill(0)];
  } catch (err) {
    console.warn('Embedding generation skipped:', err);
    return null;
  }
}

export async function extractResumeFromPdfBase64(base64Pdf: string) {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'application/pdf',
            data: base64Pdf,
          },
        },
        {
          text: 'Extract only the factual information present in this resume PDF into structured fields. Never invent or embellish anything not in the document.',
        },
      ],
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          bio: { type: Type.STRING },
          skillsList: { type: Type.ARRAY, items: { type: Type.STRING } },
          education: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                school: { type: Type.STRING },
                degree: { type: Type.STRING },
                year: { type: Type.STRING },
                details: { type: Type.STRING },
              },
              required: ['school', 'degree', 'year', 'details'],
            },
          },
          experience: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                role: { type: Type.STRING },
                org: { type: Type.STRING },
                period: { type: Type.STRING },
                bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['role', 'org', 'period', 'bullets'],
            },
          },
        },
        required: ['headline', 'bio', 'skillsList', 'education', 'experience'],
      },
    },
  });

  return JSON.parse((response.text || '{}').trim());
}

// Agent Tool Declarations for Module 08 (Your AI Career Agent)
export const agentToolDeclarations: FunctionDeclaration[] = [
  {
    name: 'create_study_task',
    description: 'Create a concrete daily or weekly study/career task in the student’s task list.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Short actionable task title' },
        category: {
          type: Type.STRING,
          description: 'Learning, Project, Discipline, or Interview',
        },
        priority: { type: Type.STRING, description: 'High, Medium, or Low' },
        dueDate: { type: Type.STRING, description: 'YYYY-MM-DD date string' },
      },
      required: ['title', 'category', 'priority'],
    },
  },
  {
    name: 'search_learning_catalog',
    description:
      'Search CareerOS curated verified learning resources and career opportunities matching a topic or skill.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Topic, skill, or category to search' },
      },
      required: ['query'],
    },
  },
  {
    name: 'create_project_draft',
    description: 'Create a new practical project in the student’s Build & Showcase workspace.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        summary: { type: Type.STRING },
        difficulty: { type: Type.STRING, description: 'Beginner, Intermediate, or Advanced' },
        techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['title', 'summary', 'difficulty', 'techStack'],
    },
  },
  {
    name: 'update_career_goal',
    description: 'Update the student’s primary target career goal on their profile.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        targetGoal: { type: Type.STRING, description: 'New career goal title' },
      },
      required: ['targetGoal'],
    },
  },
];

export async function runCareerAgentTurn(input: {
  studentContextSummary: string;
  history: Array<{ role: 'user' | 'model'; text: string }>;
  userMessage: string;
  executeTool: (name: string, args: Record<string, unknown>) => Promise<Record<string, unknown>>;
}) {
  const ai = getClient();

  const contents = [
    ...input.history.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    })),
    {
      role: 'user' as const,
      parts: [{ text: input.userMessage }],
    },
  ];

  const systemInstruction = `You are the CareerOS AI Career Agent—a personalized, practical career development companion for students and young professionals.
Live student context:
${input.studentContextSummary}

Guidelines:
- Give clear, structured, actionable advice grounded in the student's actual roadmap, skills, projects, and available study hours.
- When helpful and appropriate (e.g., if the user asks to add a study task, create a project idea, find resources, or change their goal), invoke the provided tools!
- Never pretend to be a human career counselor. Never guarantee employment, salary, or career outcomes. Never fabricate external URLs or job listings.`;

  const firstResponse = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents,
    config: {
      systemInstruction,
      tools: [{ functionDeclarations: agentToolDeclarations }],
    },
  });

  const executedTools: Array<{ name: string; resultSummary: string }> = [];
  const firstCandidateContent = firstResponse.candidates?.[0]?.content;
  const functionCalls = firstResponse.functionCalls;

  if (functionCalls && functionCalls.length > 0 && firstCandidateContent) {
    const toolResponseParts = [];
    for (const fc of functionCalls) {
      const args = (fc.args || {}) as Record<string, unknown>;
      const result = await input.executeTool(fc.name || '', args);
      executedTools.push({
        name: fc.name || 'tool',
        resultSummary: String(result.summary || 'Completed'),
      });
      toolResponseParts.push({
        functionResponse: {
          id: fc.id,
          name: fc.name,
          response: result,
        },
      });
    }

    const secondResponse = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: [
        ...contents,
        firstCandidateContent,
        {
          role: 'user',
          parts: toolResponseParts,
        },
      ],
      config: {
        systemInstruction,
        tools: [{ functionDeclarations: agentToolDeclarations }],
      },
    });

    return {
      reply: secondResponse.text || 'Done! I updated your workspace.',
      toolCalls: executedTools,
    };
  }

  return {
    reply: firstResponse.text || 'How can I help you plan your next career step today?',
    toolCalls: executedTools,
  };
}
