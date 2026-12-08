import 'dotenv/config';
import express from 'express';
import type {Request, Response} from 'express';
import fs from 'fs';
import path from 'path';
import {GoogleGenAI, ThinkingLevel} from '@google/genai';
import {createServer as createViteServer} from 'vite';

// Server configuration
const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const CURRICULUM_FILE_PATH = path.resolve(process.cwd(), 'curriculum.txt');

// Allowlists for server-side input validation
const VALID_CLASSES = new Set([
  'Primary 1',
  'Primary 2',
  'Primary 3',
  'Primary 4',
  'Primary 5',
  'Primary 6',
  'JSS 1',
  'JSS 2',
  'JSS 3',
]);

const VALID_SUBJECTS = new Set([
  'English',
  'Mathematics',
  'Integrated Science',
  'Social Studies',
]);

const VALID_LENGTHS = new Set(['30 min', '40 min', '60 min']);
const VALID_CLASS_SIZES = new Set(['Under 30', '30–50', '30-50', 'Over 50']);
const VALID_MATERIALS = new Set([
  'Chalk and board only',
  'Some charts and objects',
  'Textbooks',
]);

const VALID_EDIT_ACTIONS = new Set([
  'Simpler language',
  'Shorter',
  'More practice questions',
  'Multi-grade version',
  'Explain in Krio (beta)',
]);

// Basic per-session sliding-window rate limiter (in-memory)
const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_REQUESTS_PER_WINDOW = 20;
const MIN_GAP_MS = 2000; // 2 seconds between consecutive AI calls

interface SessionRateState {
  timestamps: number[];
  lastRequestAt: number;
}

const sessionRateMap = new Map<string, SessionRateState>();

// Periodically clear expired session entries to avoid unbounded memory growth
setInterval(() => {
  const cutoff = Date.now() - RATE_WINDOW_MS;
  for (const [key, state] of sessionRateMap.entries()) {
    const recent = state.timestamps.filter((t) => t > cutoff);
    if (recent.length === 0) {
      sessionRateMap.delete(key);
    } else {
      state.timestamps = recent;
    }
  }
}, 5 * 60 * 1000).unref();

function getSessionKey(req: Request): string {
  const rawSession = req.header('x-session-id') ?? '';
  const cleanSession = rawSession.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  return `${ip}:${cleanSession || 'anon'}`;
}

function checkRateLimit(sessionKey: string): {allowed: boolean; retryAfterSeconds?: number; message?: string} {
  const now = Date.now();
  const state = sessionRateMap.get(sessionKey) ?? {timestamps: [], lastRequestAt: 0};

  if (state.lastRequestAt > 0 && now - state.lastRequestAt < MIN_GAP_MS) {
    return {
      allowed: false,
      retryAfterSeconds: 2,
      message: 'Please wait a moment before sending another request.',
    };
  }

  const cutoff = now - RATE_WINDOW_MS;
  state.timestamps = state.timestamps.filter((t) => t > cutoff);

  if (state.timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = state.timestamps[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000));
    sessionRateMap.set(sessionKey, state);
    return {
      allowed: false,
      retryAfterSeconds,
      message: `Session limit reached (${MAX_REQUESTS_PER_WINDOW} plans per 15 minutes). Please try again in ${Math.ceil(retryAfterSeconds / 60)} minute(s).`,
    };
  }

  state.timestamps.push(now);
  state.lastRequestAt = now;
  sessionRateMap.set(sessionKey, state);
  return {allowed: true};
}

// Read the Sierra Leone curriculum reference text directly from curriculum.txt
function loadCurriculumReference(): string {
  try {
    if (!fs.existsSync(CURRICULUM_FILE_PATH)) {
      return '';
    }
    const text = fs.readFileSync(CURRICULUM_FILE_PATH, 'utf-8').trim();
    // Cap to a reasonable size so prompts remain fast on mobile connections
    return text.slice(0, 24000);
  } catch (err) {
    console.error('Could not read curriculum.txt:', err);
    return '';
  }
}

// Shared Gemini client configured via environment variable only
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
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

// Build strict system instruction grounded in Sierra Leone classrooms and curriculum.txt
function buildSystemInstruction(curriculumText: string): string {
  const curriculumBlock = curriculumText
    ? `CURRICULUM REFERENCE (from curriculum.txt):\n"""\n${curriculumText}\n"""`
    : 'CURRICULUM REFERENCE (from curriculum.txt): [No curriculum text is currently loaded.]';

  return `You are Ticha ("Lesson plans that know your classroom"), a lightweight AI lesson-planning assistant prototype from KYIC for Primary (Primary 1-6) and Junior Secondary School (JSS 1-3) teachers in Sierra Leone.

CORE RULES (follow strictly on every response):
1. LANGUAGE & LOCAL CONTEXT:
   - Write in simple, clear, practical English suitable for busy Sierra Leonean teachers reading on small Android phone screens.
   - Use familiar local Sierra Leonean examples where helpful: Leones (SLE), local markets (such as Lumley, Big Market, Bo, Kenema, or Makeni markets), local foods (rice, cassava, plantain, groundnut soup, mango, okra), and Freetown and provincial life.
2. SIERRA LEONE NATIONAL CURRICULUM GROUNDING:
   - Use ONLY the curriculum reference text provided below from curriculum.txt to cite strands or outcomes.
   - If the requested topic is covered in curriculum.txt, cite the matching strand or wording directly without inventing any outcome code.
   - If the requested topic is NOT clearly covered in curriculum.txt (or if curriculum.txt is empty), state clearly that it is not found in the loaded reference, label the plan "General guidance, check the curriculum", and write "Check the official curriculum" in the Curriculum link section.
   - NEVER invent facts, official outcome codes, dates, or statistics. Keep all content safe, respectful, and age-appropriate.
3. PRIVACY & SCOPE:
   - Only assist with lesson planning and classroom teaching preparation.
   - If a user asks about anything unrelated to lesson planning (e.g., personal advice, politics, coding, medical/legal advice, or general trivia), politely refuse in 2-3 short sentences and invite them to return to lesson planning.
   - NEVER ask for pupils' names, phone numbers, or any personal data. If the teacher accidentally types a child's name, do not repeat it; gently remind them not to enter pupils' names.
4. LESSON PLAN FORMAT (use these exact headings with concise bullet points so teachers can scan quickly):
   - **Curriculum link:** <cite from curriculum.txt, or "Check the official curriculum" / "General guidance, check the curriculum" if not covered>
   - **Learning objectives:** (2-3 clear, measurable objectives)
   - **Prior knowledge to check:** (1-2 quick questions or checks)
   - **Materials:** (low-cost and local items such as stones, bottle tops, leaves, sticks, chalk, or the school yard, matched to what the teacher has available)
   - **Introduction (5 min):** (short warm-up using local context)
   - **Main activities:** (step-by-step with timings adding up to the requested lesson length, explicitly adapted to the class size—for over 50 pupils include chorus response, chalkboard checks, and row/bench helpers)
   - **Group or pair activity:** (practical task suitable for crowded or resource-limited desks/benches)
   - **Quick assessment:** (3-5 short questions with clear answers for the teacher)
   - **Homework:** (simple, offline task requiring no internet or paid materials)
   - **Teacher notes:** (1-2 common pupil mistakes and simple ways to respond)
5. MANDATORY ENDING ON EVERY LESSON PLAN OR REVISION:
   - Include a one-line verification tip starting with **Tip to check this draft:** (e.g., "Check the answers yourself before class.", "Check that the activity fits your pupils' reading level.", or "Compare the topic against your official MBSSE syllabus.").
   - Always finish with the exact final sentence on its own line:
     This is a draft. Please review it before use.

${curriculumBlock}`;
}

interface LessonInputPayload {
  classLevel?: unknown;
  subject?: unknown;
  topic?: unknown;
  lessonLength?: unknown;
  classSize?: unknown;
  materials?: unknown;
  isMultiGrade?: unknown;
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function buildGeneratePrompt(input: LessonInputPayload): string {
  const classLevel = cleanString(input.classLevel, 30);
  const subject = cleanString(input.subject, 40);
  const topic = cleanString(input.topic, 200);
  const lessonLength = cleanString(input.lessonLength, 20);
  const classSize = cleanString(input.classSize, 20);
  const materials = cleanString(input.materials, 60);
  const isMultiGrade = Boolean(input.isMultiGrade);

  return `Create a concise, practical Sierra Leone classroom lesson plan with these exact conditions:
- Class: ${classLevel}
- Subject: ${subject}
- Topic: ${topic}
- Lesson length: ${lessonLength}
- Number of pupils: ${classSize}
- Materials available: ${materials}
- Multi-grade class: ${isMultiGrade ? 'Yes (include simple ways to keep younger and older learners busy at the same time)' : 'No (single grade)'}

Keep sections short, clear, and easy to read on a small phone screen. Follow the exact required headings, include a short checking tip, and end with "This is a draft. Please review it before use."`;
}

function buildEditPrompt(
  editAction: string,
  previousPlan: string,
  input: LessonInputPayload,
): string {
  const classLevel = cleanString(input.classLevel, 30);
  const subject = cleanString(input.subject, 40);
  const topic = cleanString(input.topic, 200);

  const actionInstructions: Record<string, string> = {
    'Simpler language':
      'Rewrite the lesson plan using very simple, short sentences and everyday words so it is even easier to read and teach aloud. Keep all required sections.',
    Shorter:
      'Make the lesson plan noticeably shorter and more compact (tight bullet points only) so the teacher can scan it in under one minute before class. Keep all required sections.',
    'More practice questions':
      'Keep the lesson plan structure, and expand the Quick assessment and Homework sections with more graded practice questions and clear teacher answers using Sierra Leonean examples.',
    'Multi-grade version':
      'Adapt this lesson plan specifically for a multi-grade classroom (two adjacent grades sitting together). Clearly show a simpler task for younger pupils and an extension task for older pupils in Main activities, Group/pair activity, and Quick assessment.',
    'Explain in Krio (beta)':
      'Keep the lesson plan structure and English headings clear, and add natural, respectful Sierra Leonean Krio explanations and classroom phrases (clearly labelled as Krio beta) alongside the main teaching steps, introduction, and key concepts so the teacher can explain clearly in Krio if needed. Note briefly that Krio text is beta and should be checked by the teacher.',
  };

  const specificRule = actionInstructions[editAction] || editAction;

  return `Revise the following lesson plan for ${classLevel} ${subject} (${topic}).

REQUESTED CHANGE (${editAction}):
${specificRule}

CURRENT DRAFT:
"""
${previousPlan}
"""

Keep all required sections, stay faithful to curriculum.txt without inventing outcome codes, include a short "Tip to check this draft:", and end with the exact line "This is a draft. Please review it before use."`;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({limit: '32kb'}));

  // Health check route
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true});
  });

  // Main lesson-plan generation & refinement route
  app.post('/api/generate-plan', async (req: Request, res: Response) => {
    const sessionKey = getSessionKey(req);
    const rate = checkRateLimit(sessionKey);
    if (!rate.allowed) {
      res.status(429).json({
        error: rate.message || 'Too many requests. Please wait before trying again.',
        retryAfterSeconds: rate.retryAfterSeconds ?? 10,
      });
      return;
    }

    const body = req.body as {
      mode?: unknown;
      lessonInput?: LessonInputPayload;
      editAction?: unknown;
      previousPlan?: unknown;
      freeMessage?: unknown;
    };

    const mode = cleanString(body?.mode, 20);
    if (mode !== 'generate' && mode !== 'edit' && mode !== 'chat') {
      res.status(400).json({error: 'Invalid request mode.'});
      return;
    }

    let userPrompt = '';

    if (mode === 'generate') {
      const input = body.lessonInput ?? {};
      const classLevel = cleanString(input.classLevel, 30);
      const subject = cleanString(input.subject, 40);
      const topic = cleanString(input.topic, 200);
      const lessonLength = cleanString(input.lessonLength, 20);
      const classSize = cleanString(input.classSize, 20);
      const materials = cleanString(input.materials, 60);

      if (
        !VALID_CLASSES.has(classLevel) ||
        !VALID_SUBJECTS.has(subject) ||
        !topic ||
        !VALID_LENGTHS.has(lessonLength) ||
        !VALID_CLASS_SIZES.has(classSize) ||
        !VALID_MATERIALS.has(materials)
      ) {
        res.status(400).json({
          error: 'Please complete all lesson details (class, subject, topic, length, pupils, and materials).',
        });
        return;
      }
      userPrompt = buildGeneratePrompt(input);
    } else if (mode === 'edit') {
      const editAction = cleanString(body.editAction, 50);
      const previousPlan = cleanString(body.previousPlan, 12000);
      if (!VALID_EDIT_ACTIONS.has(editAction) || !previousPlan) {
        res.status(400).json({error: 'Invalid edit request.'});
        return;
      }
      userPrompt = buildEditPrompt(editAction, previousPlan, body.lessonInput ?? {});
    } else {
      const freeMessage = cleanString(body.freeMessage, 500);
      const previousPlan = cleanString(body.previousPlan, 8000);
      if (!freeMessage) {
        res.status(400).json({error: 'Please type a message.'});
        return;
      }
      userPrompt = previousPlan
        ? `The teacher has an active lesson plan draft:\n"""\n${previousPlan}\n"""\n\nTeacher follow-up message: "${freeMessage}"\n\nIf this message is related to improving or adapting the lesson plan, respond concisely and practically (ending with a short checking tip and "This is a draft. Please review it before use."). If it is unrelated to lesson planning, politely refuse and guide them back to lesson planning.`
        : `Teacher message: "${freeMessage}"\n\nIf this is unrelated to Sierra Leone primary/JSS lesson planning, politely refuse and invite them to tap "New lesson" to plan a class. If it is about lesson planning, answer briefly and clearly.`;
    }

    try {
      const curriculumText = loadCurriculumReference();
      const ai = getGeminiClient();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction: buildSystemInstruction(curriculumText),
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const text = (response.text ?? '').trim();
      if (!text) {
        res.status(502).json({
          error: 'No lesson plan text was returned. Please try again.',
        });
        return;
      }

      res.json({text});
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error';
      console.error('Gemini lesson generation error:', message);

      if (message.includes('GEMINI_API_KEY')) {
        res.status(500).json({
          error: 'The AI service key is not configured on the server yet.',
        });
        return;
      }

      res.status(502).json({
        error: 'Could not reach the lesson planner right now. Please check your connection and try again.',
      });
    }
  });

  if (!IS_PRODUCTION) {
    // Development mode: mount Vite middleware inside Express on port 3000
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production mode: serve built static files from dist/
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ticha Lesson Planner running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
