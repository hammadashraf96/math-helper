import { z } from 'zod';
import { askServer } from './claude';
import { AnalysisResultSchema, imageType } from './tasks';

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;
export type MathProblem = AnalysisResult['problems'][number];
export type MathStep = MathProblem['steps'][number];

// base64 and mimeType come directly from expo-image-picker (base64: true option)
export async function analyzeMathImage(base64: string, mimeType: string = 'image/jpeg'): Promise<AnalysisResult> {
  if (!imageType(mimeType)) {
    throw new Error('This photo format is not supported. Use a JPEG, PNG, GIF or WebP image.');
  }
  return askServer({ task: 'solve', base64, mimeType }, AnalysisResultSchema);
}
