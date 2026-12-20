import { z } from 'zod';
import { askClaude } from './claude';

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

export type MathStep = z.infer<typeof MathStepSchema>;
export type MathProblem = z.infer<typeof MathProblemSchema>;
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;
type ImageType = (typeof IMAGE_TYPES)[number];

// base64 and mimeType come directly from expo-image-picker (base64: true option)
export async function analyzeMathImage(base64: string, mimeType: string = 'image/jpeg'): Promise<AnalysisResult> {
  const type = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
  if (!IMAGE_TYPES.includes(type as ImageType)) {
    throw new Error('This photo format is not supported. Use a JPEG, PNG, GIF or WebP image.');
  }

  return askClaude({
    system: MATH_SYSTEM_PROMPT,
    content: [
      { type: 'image', source: { type: 'base64', media_type: type as ImageType, data: base64 } },
      { type: 'text', text: 'Identify and solve all math problems in this image.' },
    ],
    schema: AnalysisResultSchema,
    effort: 'medium',
  });
}
