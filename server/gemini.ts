import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import type { Difficulty, QuestionType } from './types.ts';

const MODEL_ID = 'gemini-helium';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const GeneratedQuestionSchema = z.object({
  questionText: z.string().min(8),
  questionType: z.enum(['mcq', 'true_false', 'short_answer']),
  options: z.array(z.string()).default([]),
  correctAnswer: z.string().min(1),
  explanation: z.string().min(5),
  topic: z.string().min(1),
  difficulty: z.enum(['easy', 'medium', 'hard']),
});

const GeneratedPayloadSchema = z.object({
  sufficient: z.boolean().default(true),
  reason: z.string().optional(),
  questions: z.array(GeneratedQuestionSchema).default([]),
});

export interface GeneratedQuestionDTO {
  questionText: string;
  questionType: QuestionType;
  options: string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
  difficulty: Difficulty;
  source: 'gemini' | 'fallback';
}

export interface GenerateQuestionsResult {
  sufficient: boolean;
  reason?: string;
  questions: GeneratedQuestionDTO[];
  source: 'gemini' | 'fallback';
  warning?: string;
}

function normalizeQuestion(
  q: z.infer<typeof GeneratedQuestionSchema>,
  requestedType: QuestionType | 'mixed',
  defaultTopic: string,
  defaultDifficulty: Difficulty
): GeneratedQuestionDTO {
  const type: QuestionType =
    requestedType === 'mixed' ? q.questionType : requestedType;

  let options = q.options.map((o) => o.trim()).filter(Boolean);
  let correctAnswer = q.correctAnswer.trim();

  if (type === 'true_false') {
    options = ['True', 'False'];
    const lower = correctAnswer.toLowerCase();
    correctAnswer = lower.startsWith('t') ? 'True' : 'False';
  } else if (type === 'mcq') {
    if (options.length < 2) {
      options = [correctAnswer, 'None of the above', 'Not stated in notes', 'Both A and B'];
    }
    const exact = options.find(
      (opt) => opt.toLowerCase() === correctAnswer.toLowerCase()
    );
    if (!exact) {
      options[0] = correctAnswer;
    } else {
      correctAnswer = exact;
    }
  } else {
    options = [];
  }

  return {
    questionText: q.questionText.trim(),
    questionType: type,
    options,
    correctAnswer,
    explanation: q.explanation.trim(),
    topic: (q.topic || defaultTopic).trim(),
    difficulty: q.difficulty || defaultDifficulty,
    source: 'gemini',
  };
}

function buildFallbackQuestions(
  content: string,
  topic: string,
  count: number,
  questionType: QuestionType | 'mixed',
  difficulty: Difficulty
): GeneratedQuestionDTO[] {
  const sentences = content
    .replace(/\r?\n+/g, '. ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && s.split(/\s+/).length >= 5);

  const uniqueSentences = Array.from(new Set(sentences));
  if (uniqueSentences.length === 0) return [];

  const targetCount = Math.min(count, Math.max(1, uniqueSentences.length));
  const results: GeneratedQuestionDTO[] = [];

  for (let i = 0; i < targetCount; i++) {
    const sentence = uniqueSentences[i % uniqueSentences.length];
    const cleanSentence = sentence.replace(/[.!?]+$/, '');
    const words = cleanSentence.split(/\s+/);
    const chosenType: QuestionType =
      questionType === 'mixed'
        ? (['mcq', 'true_false', 'short_answer'][i % 3] as QuestionType)
        : questionType;

    // Pick an informative keyword for cloze/MCQ generation
    const keyCandidates = words
      .map((w) => w.replace(/[^a-zA-Z0-9-]/g, ''))
      .filter((w) => w.length >= 5);
    const answerWord =
      keyCandidates[Math.min(keyCandidates.length - 1, Math.floor(keyCandidates.length / 2))] ||
      words[words.length - 1].replace(/[^a-zA-Z0-9-]/g, '') ||
      topic;

    if (chosenType === 'true_false') {
      results.push({
        questionText: `Based on your notes, is the following statement true or false? "${cleanSentence}."`,
        questionType: 'true_false',
        options: ['True', 'False'],
        correctAnswer: 'True',
        explanation: `Your submitted notes directly state: "${cleanSentence}." (Generated with offline fallback extractor.)`,
        topic,
        difficulty,
        source: 'fallback',
      });
    } else if (chosenType === 'short_answer') {
      const prompt = cleanSentence.includes(':')
        ? `According to your notes, what is described by "${cleanSentence.split(':')[0].trim()}"?`
        : `Complete the key term from your notes: "${cleanSentence.replace(new RegExp(`\\b${answerWord}\\b`, 'i'), '_____')}."`;
      results.push({
        questionText: prompt,
        questionType: 'short_answer',
        options: [],
        correctAnswer: cleanSentence.includes(':')
          ? cleanSentence.split(':').slice(1).join(':').trim()
          : answerWord,
        explanation: `Reference sentence from your notes: "${cleanSentence}." (Generated with offline fallback extractor.)`,
        topic,
        difficulty,
        source: 'fallback',
      });
    } else {
      const otherWords = uniqueSentences
        .flatMap((s) => s.split(/\s+/))
        .map((w) => w.replace(/[^a-zA-Z0-9-]/g, ''))
        .filter((w) => w.length >= 5 && w.toLowerCase() !== answerWord.toLowerCase());
      const distractors = Array.from(new Set(otherWords)).slice(0, 3);
      while (distractors.length < 3) {
        const generic = ['equilibrium', 'catalyst', 'protocol', 'gradient', 'buffer'][distractors.length];
        if (!distractors.includes(generic) && generic.toLowerCase() !== answerWord.toLowerCase()) {
          distractors.push(generic);
        } else {
          distractors.push(`option-${distractors.length + 1}`);
        }
      }
      const options = [answerWord, ...distractors];
      // Deterministic shuffle
      const shift = i % options.length;
      const rotated = [...options.slice(shift), ...options.slice(0, shift)];

      results.push({
        questionText: `Which term correctly completes this statement from your notes? "${cleanSentence.replace(new RegExp(`\\b${answerWord}\\b`, 'i'), '_____')}."`,
        questionType: 'mcq',
        options: rotated,
        correctAnswer: answerWord,
        explanation: `Your notes state: "${cleanSentence}." (Generated with offline fallback extractor.)`,
        topic,
        difficulty,
        source: 'fallback',
      });
    }
  }

  return results;
}

export async function generateQuestionsFromNotes(params: {
  title: string;
  subject: string;
  topic: string;
  content: string;
  count: number;
  questionType: QuestionType | 'mixed';
  difficulty: Difficulty;
}): Promise<GenerateQuestionsResult> {
  const { title, subject, topic, content, count, questionType, difficulty } = params;
  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;

  if (wordCount < 15) {
    return {
      sufficient: false,
      reason:
        'Your study notes are too short to generate reliable questions. Please add at least 15–20 words describing the concepts you want to practice.',
      questions: [],
      source: 'gemini',
    };
  }

  const ai = getGeminiClient();
  if (!ai) {
    const fallback = buildFallbackQuestions(content, topic, count, questionType, difficulty);
    return {
      sufficient: fallback.length > 0,
      reason:
        fallback.length === 0
          ? 'Could not extract enough distinct statements from your notes. Please add complete sentences.'
          : undefined,
      questions: fallback,
      source: 'fallback',
      warning:
        'Gemini AI is currently unavailable because GEMINI_API_KEY is not configured on the server. These questions were created using the basic fallback extractor.',
    };
  }

  const typeInstruction =
    questionType === 'mixed'
      ? 'Use a balanced mix of "mcq", "true_false", and "short_answer" questions.'
      : `Every question MUST have questionType "${questionType}".`;

  const systemInstruction = `You are WeakSpot, an academic assessment generator for university students.
Generate strictly grounded practice questions ONLY from the provided study notes.
CRITICAL RULES:
1. Never invent facts, dates, definitions, or concepts absent from the provided notes.
2. If the notes are gibberish, empty, or insufficient to form meaningful questions, set sufficient to false with a helpful reason and an empty questions array.
3. ${typeInstruction}
4. For "mcq" questions, provide exactly 4 concise options and ensure correctAnswer matches one option string verbatim.
5. For "true_false" questions, set options to ["True", "False"] and correctAnswer to either "True" or "False". Include some clearly false statements formed by altering a fact from the notes.
6. For "short_answer" questions, set options to [] and keep correctAnswer concise (1-12 words).
7. Every question must include a clear, student-friendly explanation quoting or paraphrasing the exact note concept.
8. Target difficulty: ${difficulty}.`;

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_ID,
      system_instruction: systemInstruction,
      input: `Study Note Title: ${title}\nSubject: ${subject}\nTopic: ${topic}\nRequested Question Count: ${count}\n\nStudent Notes:\n"""\n${content.slice(0, 14000)}\n"""`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            sufficient: { type: 'boolean' },
            reason: { type: 'string' },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  questionText: { type: 'string' },
                  questionType: {
                    type: 'string',
                    enum: ['mcq', 'true_false', 'short_answer'],
                  },
                  options: { type: 'array', items: { type: 'string' } },
                  correctAnswer: { type: 'string' },
                  explanation: { type: 'string' },
                  topic: { type: 'string' },
                  difficulty: {
                    type: 'string',
                    enum: ['easy', 'medium', 'hard'],
                  },
                },
                required: [
                  'questionText',
                  'questionType',
                  'options',
                  'correctAnswer',
                  'explanation',
                  'topic',
                  'difficulty',
                ],
              },
            },
          },
          required: ['sufficient', 'questions'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      throw new Error('Gemini returned an empty response.');
    }

    const parsedJson = JSON.parse(rawText);
    const validated = GeneratedPayloadSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new Error('Gemini response did not match the expected question format.');
    }

    if (!validated.data.sufficient || validated.data.questions.length === 0) {
      return {
        sufficient: false,
        reason:
          validated.data.reason ||
          'Your notes do not contain enough clear conceptual facts for quiz generation. Try expanding key definitions or processes.',
        questions: [],
        source: 'gemini',
      };
    }

    const normalized = validated.data.questions
      .slice(0, count)
      .map((q) => normalizeQuestion(q, questionType, topic, difficulty));

    return {
      sufficient: true,
      questions: normalized,
      source: 'gemini',
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Unknown Gemini API error';
    console.error('[WeakSpot Gemini generate error]:', errMsg);
    const fallback = buildFallbackQuestions(content, topic, count, questionType, difficulty);
    if (fallback.length > 0) {
      return {
        sufficient: true,
        questions: fallback,
        source: 'fallback',
        warning: `Gemini AI could not complete the request (${errMsg.slice(0, 140)}). Fallback questions were extracted locally from your notes so you can retry or keep practicing.`,
      };
    }
    throw new Error(`Gemini AI question generation failed: ${errMsg}`);
  }
}

function heuristicShortAnswerCheck(studentAnswer: string, correctAnswer: string): {
  isCorrect: boolean;
  feedback: string;
} {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const a = norm(studentAnswer);
  const b = norm(correctAnswer);
  if (!a) {
    return { isCorrect: false, feedback: 'No answer was entered.' };
  }
  if (a === b || a.includes(b) || (a.length >= 4 && b.includes(a))) {
    return { isCorrect: true, feedback: 'Your answer matches the key concept.' };
  }
  const stopWords = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'are', 'was']);
  const expectedTokens = Array.from(
    new Set(b.split(' ').filter((w) => w.length > 2 && !stopWords.has(w)))
  );
  if (expectedTokens.length === 0) {
    return { isCorrect: false, feedback: `Expected concept: "${correctAnswer}".` };
  }
  const studentSet = new Set(a.split(' '));
  const matched = expectedTokens.filter((t) => studentSet.has(t)).length;
  const ratio = matched / expectedTokens.length;
  return {
    isCorrect: ratio >= 0.65,
    feedback:
      ratio >= 0.65
        ? 'Your answer captures the core idea from the notes.'
        : `Missing key terms from the expected answer ("${correctAnswer}").`,
  };
}

export async function evaluateShortAnswer(params: {
  questionText: string;
  correctAnswer: string;
  explanation: string;
  studentAnswer: string;
}): Promise<{ isCorrect: boolean; feedback: string; source: 'gemini' | 'fallback' }> {
  const { questionText, correctAnswer, explanation, studentAnswer } = params;
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (norm(studentAnswer) === norm(correctAnswer) && norm(studentAnswer).length > 0) {
    return {
      isCorrect: true,
      feedback: 'Exact match with the reference answer.',
      source: 'gemini',
    };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return { ...heuristicShortAnswerCheck(studentAnswer, correctAnswer), source: 'fallback' };
  }

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_ID,
      system_instruction:
        'You are a fair academic grader. Compare the student answer semantically against the expected answer and explanation. Minor typos or paraphrasing that preserves meaning count as correct. Return JSON with isCorrect (boolean) and concise feedback (1 sentence).',
      input: `Question: ${questionText}\nExpected Answer: ${correctAnswer}\nContext Explanation: ${explanation}\nStudent Answer: ${studentAnswer}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            isCorrect: { type: 'boolean' },
            feedback: { type: 'string' },
          },
          required: ['isCorrect', 'feedback'],
        },
      },
    });
    const text = interaction.output_text?.trim();
    if (!text) throw new Error('Empty grader response');
    const parsed = z
      .object({ isCorrect: z.boolean(), feedback: z.string() })
      .parse(JSON.parse(text));
    return { ...parsed, source: 'gemini' };
  } catch {
    return { ...heuristicShortAnswerCheck(studentAnswer, correctAnswer), source: 'fallback' };
  }
}
