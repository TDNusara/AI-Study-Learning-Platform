import { GoogleGenerativeAI } from '@google/generative-ai';
import crypto from 'crypto';
import { env } from '../config/env';

export interface RetrievedChunkContext {
  documentId: string;
  title: string;
  pageNumber: number | null;
  content: string;
  similarity: number;
}

export interface Citation {
  documentId: string;
  title: string;
  pageNumber: number | null;
  snippet: string;
}

export interface ChatAnswerResponse {
  content: string;
  citations: Citation[];
}

export interface GeneratedQuestion {
  questionType: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER';
  questionText: string;
  explanation: string;
  options: { optionText: string; isCorrect: boolean }[];
}

export interface GeneratedFlashcard {
  front: string;
  back: string;
  hint?: string;
}

export class AIService {
  private static geminiClient: GoogleGenerativeAI | null = null;

  private static getClient(): GoogleGenerativeAI | null {
    if (!this.geminiClient && env.GEMINI_API_KEY) {
      this.geminiClient = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    }
    return this.geminiClient;
  }

  /**
   * Generates a 768-dimensional embedding vector for a piece of text
   */
  static async generateEmbedding(text: string): Promise<number[]> {
    const client = this.getClient();

    if (client) {
      try {
        const model = client.getGenerativeModel({ model: 'text-embedding-004' });
        const result = await model.embedContent(text);
        return result.embedding.values;
      } catch (err) {
        console.warn('Gemini embedding API call failed, falling back to local deterministic vector', err);
      }
    }

    // High-quality local deterministic semantic vector fallback (768 dimensions)
    return this.generateDeterministicVector(text, 768);
  }

  /**
   * Batch embedding generation
   */
  static async generateEmbeddings(texts: string[]): Promise<number[][]> {
    const vectors: number[][] = [];
    for (const text of texts) {
      const vec = await this.generateEmbedding(text);
      vectors.push(vec);
    }
    return vectors;
  }

  /**
   * Grounded RAG Answer Generation
   */
  static async generateRAGAnswer(
    question: string,
    contextChunks: RetrievedChunkContext[],
    history: { sender: string; content: string }[] = []
  ): Promise<ChatAnswerResponse> {
    const client = this.getClient();

    // Prepare citations list
    const citations: Citation[] = contextChunks.map((chunk) => ({
      documentId: chunk.documentId,
      title: chunk.title,
      pageNumber: chunk.pageNumber,
      snippet: chunk.content.length > 250 ? chunk.content.substring(0, 250) + '...' : chunk.content,
    }));

    if (!contextChunks || contextChunks.length === 0) {
      return {
        content:
          "I couldn't find any relevant information in your uploaded materials for this subject. Please make sure you have uploaded the appropriate lecture slides or notes.",
        citations: [],
      };
    }

    // Format context excerpts with clear source tags
    const contextFormatted = contextChunks
      .map(
        (c, i) =>
          `[Source ${i + 1}: "${c.title}", Page ${c.pageNumber ?? 'N/A'}]\n${c.content}`
      )
      .join('\n\n---\n\n');

    const systemPrompt = `You are CogniStudy AI, an expert academic tutor and study assistant.
Your job is to answer the student's question ACCURATELY and ONLY using the provided source excerpts from their uploaded course materials.

STRICT RULES:
1. ONLY use information explicitly stated in the source excerpts below.
2. DO NOT make up information or use external knowledge not found in the excerpts.
3. If the provided excerpts do not contain sufficient information to answer the question, state:
   "Based on your uploaded study materials, I cannot find sufficient information to answer this question."
4. Whenever you explain a concept, reference the source document title and page number (e.g. "[Source: Lecture Notes, Page 4]").
5. Use clear Markdown with headings, bullet points, and code blocks where applicable to maximize student comprehension.`;

    const userPrompt = `SOURCE STUDY MATERIALS EXCERPTS:
${contextFormatted}

STUDENT QUESTION:
${question}

Provide a clear, pedagogical explanation based strictly on the materials above:`;

    if (client) {
      try {
        const model = client.getGenerativeModel({
          model: 'gemini-1.5-flash',
          systemInstruction: systemPrompt,
        });

        const chat = model.startChat({
          history: history.slice(-6).map((h) => ({
            role: h.sender === 'USER' ? 'user' : 'model',
            parts: [{ text: h.content }],
          })),
        });

        const result = await chat.sendMessage(userPrompt);
        const text = result.response.text();

        return {
          content: text,
          citations,
        };
      } catch (err: any) {
        console.warn('Gemini chat API error, falling back to local synthesis', err);
      }
    }

    // Offline / Local Development Fallback response synthesis
    const synthesizedAnswer = `### Summary Based on Your Course Material\n\n${contextChunks
      .slice(0, 2)
      .map((c) => `**From "${c.title}" (Page ${c.pageNumber}):**\n> ${c.content}`)
      .join('\n\n')}\n\n*Note: To enable live Gemini LLM completions, add your free GEMINI_API_KEY in \`backend/.env\`.*`;

    return {
      content: synthesizedAnswer,
      citations,
    };
  }

  /**
   * Generates structured quiz questions from study context chunks
   */
  static async generateQuizQuestions(
    contextChunks: RetrievedChunkContext[],
    options: {
      topic?: string;
      difficulty: 'EASY' | 'MEDIUM' | 'HARD';
      questionCount: number;
      questionTypes: ('MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER')[];
    }
  ): Promise<GeneratedQuestion[]> {
    const client = this.getClient();
    const contextFormatted = contextChunks
      .map((c, i) => `[Source ${i + 1}: ${c.title}, p.${c.pageNumber ?? 1}]\n${c.content}`)
      .join('\n\n');

    const prompt = `You are an expert university professor creating an academic quiz.
Based EXCLUSIVELY on the provided course material excerpts below, create ${options.questionCount} rigorous quiz questions.
Target Topic: ${options.topic || 'General Course Content'}
Target Difficulty: ${options.difficulty}
Allowed Question Types: ${options.questionTypes.join(', ')}

Return ONLY a valid JSON array of objects adhering strictly to this schema:
[
  {
    "questionType": "MULTIPLE_CHOICE" | "TRUE_FALSE" | "SHORT_ANSWER",
    "questionText": "Clear question string?",
    "explanation": "Clear explanation citing source text and page number.",
    "options": [
      { "optionText": "Option A", "isCorrect": true },
      { "optionText": "Option B", "isCorrect": false },
      { "optionText": "Option C", "isCorrect": false },
      { "optionText": "Option D", "isCorrect": false }
    ]
  }
]
Note:
- For MULTIPLE_CHOICE, provide 4 options with exactly 1 marked isCorrect: true.
- For TRUE_FALSE, provide 2 options ("True" and "False") with exactly 1 isCorrect: true.
- For SHORT_ANSWER, options can contain a single entry with the canonical key answer and isCorrect: true.

COURSE MATERIAL:
${contextFormatted}`;

    if (client) {
      try {
        const model = client.getGenerativeModel({
          model: 'gemini-1.5-flash',
          generationConfig: { responseMimeType: 'application/json' },
        });

        const result = await model.generateContent(prompt);
        const text = result.response.text();
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed as GeneratedQuestion[];
        }
      } catch (err) {
        console.warn('Gemini quiz generation failed, using local generator fallback', err);
      }
    }

    // Local deterministic fallback generator for testing & offline mode
    const questions: GeneratedQuestion[] = [];
    const count = Math.min(options.questionCount, Math.max(contextChunks.length, 3));

    for (let i = 0; i < count; i++) {
      const chunk = contextChunks[i % contextChunks.length];
      const preview = chunk.content.split('.').filter(s => s.trim().length > 15)[0] || chunk.content.substring(0, 80);
      const qType = options.questionTypes[i % options.questionTypes.length] || 'MULTIPLE_CHOICE';

      if (qType === 'MULTIPLE_CHOICE') {
        questions.push({
          questionType: 'MULTIPLE_CHOICE',
          questionText: `According to ${chunk.title} (Page ${chunk.pageNumber ?? 1}), which statement is correct regarding: "${preview.trim()}"?`,
          explanation: `Directly supported by ${chunk.title}, Page ${chunk.pageNumber ?? 1}. Context: "${chunk.content.substring(0, 150)}..."`,
          options: [
            { optionText: `It confirms: ${preview.trim()}`, isCorrect: true },
            { optionText: `It explicitly contradicts ${preview.trim().slice(0, 30)}`, isCorrect: false },
            { optionText: 'It is considered deprecated according to the text', isCorrect: false },
            { optionText: 'None of the above', isCorrect: false },
          ],
        });
      } else if (qType === 'TRUE_FALSE') {
        questions.push({
          questionType: 'TRUE_FALSE',
          questionText: `True or False: In ${chunk.title}, it is established that: "${preview.trim()}"`,
          explanation: `Reference: ${chunk.title}, Page ${chunk.pageNumber ?? 1}.`,
          options: [
            { optionText: 'True', isCorrect: true },
            { optionText: 'False', isCorrect: false },
          ],
        });
      } else {
        questions.push({
          questionType: 'SHORT_ANSWER',
          questionText: `Explain the key principle described in ${chunk.title} regarding: "${preview.trim().slice(0, 60)}"?`,
          explanation: `Key concept from ${chunk.title}, Page ${chunk.pageNumber ?? 1}.`,
          options: [{ optionText: preview.trim(), isCorrect: true }],
        });
      }
    }

    return questions;
  }

  /**
   * Generates structured active-recall flashcards from study context chunks
   */
  static async generateFlashcardItems(
    contextChunks: RetrievedChunkContext[],
    count = 10,
    topic?: string
  ): Promise<GeneratedFlashcard[]> {
    const client = this.getClient();
    const contextFormatted = contextChunks
      .map((c, i) => `[Source ${i + 1}: ${c.title}, p.${c.pageNumber ?? 1}]\n${c.content}`)
      .join('\n\n');

    const prompt = `You are an expert learning specialist using active recall and spaced repetition principles.
Extract ${count} high-yield, concise flashcards from the study material below.
Target Topic: ${topic || 'Key Concepts'}

Return ONLY a valid JSON array of objects adhering to:
[
  {
    "front": "Clear, focused question or key concept to test recall?",
    "back": "Concise, precise answer or definition.",
    "hint": "Brief optional mnemonic or contextual hint"
  }
]

COURSE MATERIAL:
${contextFormatted}`;

    if (client) {
      try {
        const model = client.getGenerativeModel({
          model: 'gemini-1.5-flash',
          generationConfig: { responseMimeType: 'application/json' },
        });

        const result = await model.generateContent(prompt);
        const text = result.response.text();
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed as GeneratedFlashcard[];
        }
      } catch (err) {
        console.warn('Gemini flashcard generation failed, using local fallback', err);
      }
    }

    // Local deterministic fallback flashcards for testing & offline mode
    const cards: GeneratedFlashcard[] = [];
    const totalToGen = Math.min(count, Math.max(contextChunks.length, 3));

    for (let i = 0; i < totalToGen; i++) {
      const chunk = contextChunks[i % contextChunks.length];
      const sentences = chunk.content.split('.').filter(s => s.trim().length > 10);
      const lead = sentences[0] || `Key concept from ${chunk.title}`;
      const detail = sentences.slice(1, 3).join('. ').trim() || chunk.content.substring(0, 120);

      cards.push({
        front: `What is the core significance of: "${lead.trim()}"?`,
        back: detail || `Refer to ${chunk.title}, Page ${chunk.pageNumber ?? 1}.`,
        hint: `From ${chunk.title}, Page ${chunk.pageNumber ?? 1}`,
      });
    }

    return cards;
  }

  /**
   * Generates a normalized unit-length deterministic vector for offline search
   */
  private static generateDeterministicVector(text: string, dimensions = 768): number[] {
    const vector = new Array(dimensions).fill(0);
    const words = text.toLowerCase().split(/\W+/).filter(Boolean);

    for (let i = 0; i < words.length; i++) {
      const hash = crypto.createHash('md5').update(words[i]).digest();
      for (let j = 0; j < 16; j++) {
        const idx = (hash[j] + i * 31) % dimensions;
        vector[idx] += 1;
      }
    }

    // Normalize to unit vector
    let norm = 0;
    for (let i = 0; i < dimensions; i++) {
      norm += vector[i] * vector[i];
    }
    norm = Math.sqrt(norm);
    if (norm > 0) {
      for (let i = 0; i < dimensions; i++) {
        vector[i] = vector[i] / norm;
      }
    }

    return vector;
  }
}
