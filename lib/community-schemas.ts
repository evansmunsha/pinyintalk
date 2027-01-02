import { z } from "zod";

const noHanzi = (text: string) => !/[\u3400-\u9fff]/.test(text);

export const communityQuestionSchema = z.object({
  text: z
    .string()
    .trim()
    .min(3, "Type your question")
    .max(500)
    .refine(noHanzi, "Please type pinyin, not Chinese characters"),
  // The topic is optional. An empty text means no topic was chosen. See lib/post-topic.ts.
  level: z.enum(["", "beginner", "tones", "travel"]),
  groupId: z.string().trim().min(1).max(60).optional(),
});

export const communityVoiceQuestionSchema = communityQuestionSchema.extend({
  meaning: z.string().trim().min(1).max(300).refine(noHanzi, "Please write the meaning in English"),
});

export const teacherResponseSchema = z.object({
  text: z.string().trim().min(3, "Write a reply").max(1000).refine(noHanzi, "Please use English or pinyin, not Chinese characters"),
  examplePinyin: z.string().trim().max(240).refine(noHanzi, "Please use pinyin, not Chinese characters"),
});

// A post with a picture in a group. "alt" says what is on the picture, for people who cannot see it.
export const picturePostSchema = z.object({
  text: communityQuestionSchema.shape.text,
  meaning: z.string().trim().max(300).refine(noHanzi, "Please write the meaning in English"),
  alt: z.string().trim().max(120).refine(noHanzi, "Please use English or pinyin, not Chinese characters"),
});
