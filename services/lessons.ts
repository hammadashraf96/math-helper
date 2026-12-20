import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';
import { ALL_LESSONS } from '@/constants/lessonData/index';
import { askClaude } from './claude';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface WorkedExample {
  problem: string;
  steps: string[];
  answer: string;
}

export interface PracticeProblem {
  question: string;
  hint: string;
  steps: string[];
  answer: string;
}

export interface LessonContent {
  topicTitle: string;
  courseTitle: string;
  introduction: string;
  keyConcepts: string[];
  keyFormulas: string[];
  workedExamples: WorkedExample[];
  practiceProblems: PracticeProblem[];
  summary: string;
}

// Cache key for AI-generated premium lessons (static lessons need no cache)
const AI_CACHE_PREFIX = '@math_helper_ai_lesson_v1_';

// ─── Main entry point ─────────────────────────────────────────────────────────

/**
 * Returns a lesson for the given topic.
 * 1. Checks the bundled static lesson library (instant, no network)
 * 2. Falls back to AsyncStorage cache (previously AI-generated)
 * 3. Falls back to AI generation (premium — requires API key)
 */
export async function getLesson(
  courseId: string,
  topicId: string,
  topicTitle: string,
  courseTitle: string
): Promise<LessonContent> {
  const key = `${courseId}_${topicId}`;

  // 1. Bundled static lesson — instant
  const staticLesson = (ALL_LESSONS as Record<string, LessonContent>)[key];
  if (staticLesson) return staticLesson;

  // 2. Previously AI-generated lesson (cached)
  try {
    const cached = await AsyncStorage.getItem(`${AI_CACHE_PREFIX}${key}`);
    if (cached) return JSON.parse(cached) as LessonContent;
  } catch {
    // ignore cache read errors
  }

  // 3. AI generation (premium fallback)
  const lesson = await generateLesson(topicTitle, courseTitle);
  try {
    await AsyncStorage.setItem(`${AI_CACHE_PREFIX}${key}`, JSON.stringify(lesson));
  } catch {
    // ignore cache write errors
  }
  return lesson;
}

// ─── AI Generation (premium / fallback) ──────────────────────────────────────

const LessonSchema = z.object({
  introduction: z.string(),
  keyConcepts: z.array(z.string()),
  keyFormulas: z.array(z.string()),
  workedExamples: z.array(
    z.object({ problem: z.string(), steps: z.array(z.string()), answer: z.string() })
  ),
  practiceProblems: z.array(
    z.object({ question: z.string(), hint: z.string(), steps: z.array(z.string()), answer: z.string() })
  ),
  summary: z.string(),
});

async function generateLesson(
  topicTitle: string,
  courseTitle: string
): Promise<LessonContent> {
  const lesson = await askClaude({
    content: `You are an expert math tutor. Create a comprehensive lesson.

Topic: "${topicTitle}"
Course: "${courseTitle}"

Include:
- a 2-sentence introduction
- 4 key concepts
- the key formulas, each wrapped in $$...$$
- 2 worked examples with 3 to 4 steps each
- 3 practice problems, each with a hint and 3 to 4 steps
- a 1 to 2 sentence summary with the key takeaway

Use $...$ for inline math and $$...$$ for display equations.`,
    schema: LessonSchema,
    effort: 'low',
  });

  return { topicTitle, courseTitle, ...lesson };
}
