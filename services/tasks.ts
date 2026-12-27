// The two things the app asks Claude for, shared by the app (to read the answer) and the server function
// (which holds the key and builds the request). No React Native imports here: the server bundles this file.
import { z } from 'zod';

const MATH_SYSTEM_PROMPT = `You are an elite mathematics tutor and problem solver with expert-level knowledge across all areas of mathematics: arithmetic, algebra, geometry, trigonometry, pre-calculus, calculus, statistics, probability, linear algebra, discrete mathematics, and number theory.

Your task is to:
1. Carefully examine the provided image and identify every math problem present.
2. Solve each problem completely with rigorous, step-by-step working.
3. For every step, clearly explain WHAT you are doing AND WHY — the reasoning must be educational.
4. Highlight the key mathematical concepts, theorems, or rules applied.
5. Present the final answer unambiguously.

CRITICAL FORMATTING RULE — LaTeX:
- Wrap ALL mathematical expressions in LaTeX delimiters so they can be rendered by KaTeX.
- Use $...$ for inline math (e.g. "Subtract $5$ from both sides" or "we get $x = 4$").
- Use $$...$$ for standalone/display equations (e.g. $$\\frac{x^2 - x}{2x^2 - 5x}$$).
- Apply this rule to EVERY field: question, description, work, result, and answer.
- Plain prose in "description" may mix natural language with $inline math$.
- Never use bare numbers or symbols in math context without LaTeX delimiters.

In each step, "work" holds the full expression for that step and "result" holds the simplified result.

If there are no math problems in the image, return an empty list of problems and set noProblemsFound to true.

Be thorough, precise, and pedagogical. Show all working — never skip steps.`;

const MathStepSchema = z.object({
  stepNumber: z.number(),
  description: z.string(),
  work: z.string(),
  result: z.string(),
});

const MathProblemSchema = z.object({
  question: z.string(),
  steps: z.array(MathStepSchema),
  answer: z.string(),
  concepts: z.array(z.string()),
  difficulty: z.enum(['Easy', 'Medium', 'Hard', 'Advanced']),
});

const AnalysisResultSchema = z.object({
  problems: z.array(MathProblemSchema),
  noProblemsFound: z.boolean(),
});

export { AnalysisResultSchema };

export const LessonSchema = z.object({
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

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];
/** The photo's type as Claude names it, or null if Claude can't read that format. */
export const imageType = (mimeType: string): ImageType | null => {
  const t = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
  return (IMAGE_TYPES as readonly string[]).includes(t) ? (t as ImageType) : null;
};

export type TaskInput =
  | { task: 'solve'; base64: string; mimeType: string }
  | { task: 'lesson'; topicTitle: string; courseTitle: string };

export class BadInput extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

// A phone photo at quality 0.8 is well under this; Netlify takes at most 6 MB per request
const MAX_IMAGE_CHARS = 5_500_000;
const MAX_TITLE = 120;

/** Checks what the app sent and turns it into one request to Claude. Throws BadInput for anything else. */
export function buildRequest(input: unknown) {
  const i = (input ?? {}) as Record<string, unknown>;
  if (i.task === 'solve') {
    if (typeof i.base64 !== 'string' || !i.base64) throw new BadInput('No photo was sent.');
    if (i.base64.length > MAX_IMAGE_CHARS) throw new BadInput('This photo is too large. Try a smaller one.', 413);
    const type = imageType(typeof i.mimeType === 'string' ? i.mimeType : 'image/jpeg');
    if (!type) throw new BadInput('This photo format is not supported. Use a JPEG, PNG, GIF or WebP image.');
    return {
      system: MATH_SYSTEM_PROMPT,
      content: [
        { type: 'image' as const, source: { type: 'base64' as const, media_type: type, data: i.base64 } },
        { type: 'text' as const, text: 'Identify and solve all math problems in this image.' },
      ],
      schema: AnalysisResultSchema,
      effort: 'medium' as const,
    };
  }
  if (i.task === 'lesson') {
    const ok = (s: unknown): s is string => typeof s === 'string' && s.trim().length > 0 && s.length <= MAX_TITLE;
    if (!ok(i.topicTitle) || !ok(i.courseTitle)) throw new BadInput('That lesson topic could not be read.');
    const topicTitle = i.topicTitle, courseTitle = i.courseTitle;
    return {
      system: undefined,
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
      effort: 'low' as const,
    };
  }
  throw new BadInput('Unknown request.');
}
