import { z } from "zod";

const questionSchema = z.object({
    id: z.number().int(),
    question: z.string().trim().min(1),
    options: z.array(z.string().trim().min(1)).length(4),
    correctAnswer: z.string().trim().min(1),
}).refine((question) => question.options.includes(question.correctAnswer), {
    message: "Correct answer must match an option",
});

const quizSchema = z.object({
    title: z.string().trim().min(1),
    topic: z.string().trim().min(1),
    questions: z.array(questionSchema).min(1),
});

export type QuizQuestion = z.infer<typeof questionSchema>;
export type QuizData = z.infer<typeof quizSchema>;

const MAX_ATTEMPTS = 3;

function parseQuiz(content: string, expectedCount: number): QuizData {
    const cleaned = content.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    const value: unknown = JSON.parse(start !== -1 && end !== -1 ? cleaned.slice(start, end + 1) : cleaned);
    const quiz = quizSchema.parse(value);
    if (quiz.questions.length !== expectedCount) {
        throw new Error(`Expected ${expectedCount} questions, received ${quiz.questions.length}`);
    }
    if (new Set(quiz.questions.map((question) => question.id)).size !== quiz.questions.length) {
        throw new Error("Question IDs must be unique");
    }
    return quiz;
}

export async function generateQuiz(
    apiKey: string,
    text: string,
    numQuestions: number = 5,
    difficulty: string = 'medium'
): Promise<QuizData> {
    const prompt = `
You are an elite educational assessment designer with expertise in creating exam-caliber questions. Your mission: craft ${numQuestions} multiple-choice questions that rigorously prepare students for competitive exams while building genuine understanding.

CORE OBJECTIVE:
Generate questions that mirror real exam formats, test deep comprehension, and help students identify knowledge gaps before the actual test.

PARAMETERS:
- Questions to Generate: ${numQuestions}
- Difficulty Level: ${difficulty}

DIFFICULTY SPECIFICATIONS:
- Easy: Basic factual recall, definitions, and simple matching.
- Medium: Application of concepts, cause-and-effect, and simple analysis.
- Hard: Complex synthesis, multi-step problem solving, critical evaluation, and subtle distractor differentiation.

INSTRUCTIONS:
1. Analyze the provided text thoroughly to extract key concepts, dates, definitions, and relationships.
2. Formulate ${numQuestions} multiple-choice questions based ONLY on the provided text.
3. For each question, provide 4 options (A, B, C, D) where only one is correct.
4. Ensure distractors (incorrect options) are plausible and related to the content to test true understanding.
5. Provide the correct answer for each question.
6. Also, identify the main topic/subject of the text (e.g., "Biology", "History", "Physics") and provide a suitable title for the quiz.

OUTPUT FORMAT:
Return the result strictly as a JSON object with the following structure:
{
    "title": "A descriptive title for the quiz",
    "topic": "The main subject or topic",
    "questions": [
        {
            "id": 1,
            "question": "Question text here...",
            "options": ["Option A", "Option B", "Option C", "Option D"],
            "correctAnswer": "The correct option text (must match one of the options exactly)"
        }
    ]
}

SYSTEM MESSAGE:
You are a helpful AI assistant that generates quizzes. You must respond with a valid JSON object only. Do not include any markdown formatting or explanatory text outside the JSON.

TEXT TO ANALYZE:
"${text}"
`;

    let lastError: unknown;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
            const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "HTTP-Referer": "https://study-flashcard.app",
                "X-Title": "Study Flashcard"
            },
            body: JSON.stringify({
                "model": "qwen/qwen3.8-27b",
                "messages": [
                    {
                        "role": "system",
                        "content": "You are a helpful AI assistant that generates quizzes. You must respond with a valid JSON object only. Do not include any markdown formatting or explanatory text outside the JSON."
                    },
                    { "role": "user", "content": prompt }
                ],
                "temperature": 0.3
            })
        });

            if (!response.ok) {
                // Do not retry permanent API failures such as invalid credentials.
                if (response.status !== 429 && response.status < 500) {
                    throw new PermanentQuizError(`API request failed with status ${response.status}`);
                }
                throw new Error(`API request failed with status ${response.status}`);
            }
            const result: any = await response.json();
            const content = result?.choices?.[0]?.message?.content;
            if (typeof content !== "string") {
                throw new Error("Invalid response format: missing message content");
            }
            return parseQuiz(content, numQuestions);
        } catch (error: unknown) {
            if (error instanceof PermanentQuizError) throw error;
            lastError = error;
            console.warn(`[Quiz] Attempt ${attempt}/${MAX_ATTEMPTS} failed validation or generation.`);
            if (attempt < MAX_ATTEMPTS) {
                await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
            }
        }
    }
    const detail = lastError instanceof Error ? lastError.message : "Unknown error";
    throw new Error(`Quiz generation failed after ${MAX_ATTEMPTS} attempts: ${detail}`);
}

class PermanentQuizError extends Error {}
