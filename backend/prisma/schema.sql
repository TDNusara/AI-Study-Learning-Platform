-- =============================================================================
-- AI Study & Learning Platform - Complete Database Schema SQL
-- Target Database: PostgreSQL 16+ / 18
-- =============================================================================

-- Step 1: Create Database (Run this in pgAdmin or psql default database)
-- CREATE DATABASE study_platform;

-- Step 2: Switch to database
-- \c study_platform;

-- Step 3: Enable UUID and Vector Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
-- Note: If pgvector is installed in your PostgreSQL extensions, enable it:
-- CREATE EXTENSION IF NOT EXISTS vector;

-- -----------------------------------------------------------------------------
-- ENUMS
-- -----------------------------------------------------------------------------

DO $$ BEGIN
  CREATE TYPE "Role" AS ENUM ('STUDENT', 'ADMIN');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "DocumentStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "QuestionType" AS ENUM ('MULTIPLE_CHOICE', 'TRUE_FALSE', 'SHORT_ANSWER');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "Difficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "SummaryType" AS ENUM ('SHORT', 'MEDIUM', 'DETAILED', 'KEY_POINTS', 'DEFINITIONS', 'EXAM_NOTES');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "NotificationType" AS ENUM ('DOCUMENT_PROCESSED', 'DOCUMENT_FAILED', 'QUIZ_READY', 'RECOMMENDATION', 'SYSTEM_ALERT');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- -----------------------------------------------------------------------------
-- USERS & AUTHENTICATION
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS "users" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "email" VARCHAR(255) NOT NULL UNIQUE,
    "passwordHash" VARCHAR(255) NOT NULL,
    "firstName" VARCHAR(100) NOT NULL,
    "lastName" VARCHAR(100) NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'STUDENT',
    "avatarUrl" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT FALSE,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "refresh_tokens" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "tokenHash" VARCHAR(255) NOT NULL UNIQUE,
    "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_refresh_tokens_userId" ON "refresh_tokens"("userId");

-- -----------------------------------------------------------------------------
-- SUBJECTS
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS "subjects" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "name" VARCHAR(150) NOT NULL,
    "description" TEXT,
    "colorCode" VARCHAR(10) NOT NULL DEFAULT '#3B82F6',
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_subjects_userId" ON "subjects"("userId");

-- -----------------------------------------------------------------------------
-- DOCUMENTS & CHUNKS
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS "documents" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "subjectId" UUID NOT NULL REFERENCES "subjects"("id") ON DELETE CASCADE,
    "title" VARCHAR(255) NOT NULL,
    "fileName" VARCHAR(255) NOT NULL,
    "fileKey" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileType" VARCHAR(50) NOT NULL,
    "fileSizeBytes" INTEGER NOT NULL,
    "pageCount" INTEGER NOT NULL DEFAULT 0,
    "status" "DocumentStatus" NOT NULL DEFAULT 'PENDING',
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_documents_userId_subjectId" ON "documents"("userId", "subjectId");

CREATE TABLE IF NOT EXISTS "document_chunks" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "documentId" UUID NOT NULL REFERENCES "documents"("id") ON DELETE CASCADE,
    "chunkIndex" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "pageNumber" INTEGER,
    "tokenCount" INTEGER NOT NULL,
    -- Store embeddings as vector(768) if extension active, or TEXT/FLOAT array
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_document_chunks_documentId" ON "document_chunks"("documentId");

-- -----------------------------------------------------------------------------
-- CONVERSATIONS & MESSAGES (AI CHAT & RAG)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS "conversations" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "subjectId" UUID REFERENCES "subjects"("id") ON DELETE SET NULL,
    "title" VARCHAR(255) NOT NULL DEFAULT 'New Chat',
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_conversations_userId" ON "conversations"("userId");

CREATE TABLE IF NOT EXISTS "messages" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "conversationId" UUID NOT NULL REFERENCES "conversations"("id") ON DELETE CASCADE,
    "sender" VARCHAR(20) NOT NULL,
    "content" TEXT NOT NULL,
    "citations" JSONB,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_messages_conversationId" ON "messages"("conversationId");

-- -----------------------------------------------------------------------------
-- SUMMARIES
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS "summaries" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "documentId" UUID REFERENCES "documents"("id") ON DELETE SET NULL,
    "title" VARCHAR(255) NOT NULL,
    "summaryType" "SummaryType" NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_summaries_userId" ON "summaries"("userId");

-- -----------------------------------------------------------------------------
-- QUIZZES & ATTEMPTS
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS "quizzes" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "subjectId" UUID NOT NULL REFERENCES "subjects"("id") ON DELETE CASCADE,
    "documentId" UUID REFERENCES "documents"("id") ON DELETE SET NULL,
    "title" VARCHAR(255) NOT NULL,
    "topic" VARCHAR(255) NOT NULL,
    "difficulty" "Difficulty" NOT NULL DEFAULT 'MEDIUM',
    "totalQuestions" INTEGER NOT NULL,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_quizzes_userId_subjectId" ON "quizzes"("userId", "subjectId");

CREATE TABLE IF NOT EXISTS "quiz_questions" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "quizId" UUID NOT NULL REFERENCES "quizzes"("id") ON DELETE CASCADE,
    "questionType" "QuestionType" NOT NULL,
    "questionText" TEXT NOT NULL,
    "explanation" TEXT,
    "orderNumber" INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_quiz_questions_quizId" ON "quiz_questions"("quizId");

CREATE TABLE IF NOT EXISTS "quiz_options" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "questionId" UUID NOT NULL REFERENCES "quiz_questions"("id") ON DELETE CASCADE,
    "optionText" TEXT NOT NULL,
    "isCorrect" BOOLEAN NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_quiz_options_questionId" ON "quiz_options"("questionId");

CREATE TABLE IF NOT EXISTS "quiz_attempts" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "quizId" UUID NOT NULL REFERENCES "quizzes"("id") ON DELETE CASCADE,
    "score" DOUBLE PRECISION NOT NULL,
    "maxScore" DOUBLE PRECISION NOT NULL,
    "percentage" DOUBLE PRECISION NOT NULL,
    "timeSpentSec" INTEGER NOT NULL,
    "completedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_quiz_attempts_userId_quizId" ON "quiz_attempts"("userId", "quizId");

CREATE TABLE IF NOT EXISTS "quiz_answers" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "attemptId" UUID NOT NULL REFERENCES "quiz_attempts"("id") ON DELETE CASCADE,
    "questionId" UUID NOT NULL REFERENCES "quiz_questions"("id") ON DELETE CASCADE,
    "selectedOption" TEXT,
    "isCorrect" BOOLEAN NOT NULL,
    "pointsAwarded" DOUBLE PRECISION NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_quiz_answers_attemptId" ON "quiz_answers"("attemptId");

-- -----------------------------------------------------------------------------
-- FLASHCARDS & SPACED REPETITION (SM-2)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS "flashcard_sets" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "subjectId" UUID NOT NULL REFERENCES "subjects"("id") ON DELETE CASCADE,
    "documentId" UUID REFERENCES "documents"("id") ON DELETE SET NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_flashcard_sets_userId_subjectId" ON "flashcard_sets"("userId", "subjectId");

CREATE TABLE IF NOT EXISTS "flashcards" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "setId" UUID NOT NULL REFERENCES "flashcard_sets"("id") ON DELETE CASCADE,
    "front" TEXT NOT NULL,
    "back" TEXT NOT NULL,
    "hint" TEXT,
    "easinessFactor" DOUBLE PRECISION NOT NULL DEFAULT 2.5,
    "intervalDays" INTEGER NOT NULL DEFAULT 0,
    "repetitions" INTEGER NOT NULL DEFAULT 0,
    "nextReviewDate" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastReviewedAt" TIMESTAMP WITH TIME ZONE,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_flashcards_setId_nextReviewDate" ON "flashcards"("setId", "nextReviewDate");

CREATE TABLE IF NOT EXISTS "flashcard_reviews" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "flashcardId" UUID NOT NULL REFERENCES "flashcards"("id") ON DELETE CASCADE,
    "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "rating" INTEGER NOT NULL,
    "reviewedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_flashcard_reviews_userId" ON "flashcard_reviews"("userId");

-- -----------------------------------------------------------------------------
-- ANALYTICS & WEAK TOPIC DETECTION
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS "topic_progress" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "subjectId" UUID NOT NULL REFERENCES "subjects"("id") ON DELETE CASCADE,
    "topicName" VARCHAR(255) NOT NULL,
    "masteryScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalAttempts" INTEGER NOT NULL DEFAULT 0,
    "correctAnswers" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "unique_user_subject_topic" UNIQUE ("userId", "subjectId", "topicName")
);

CREATE TABLE IF NOT EXISTS "study_sessions" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "subjectId" UUID NOT NULL REFERENCES "subjects"("id") ON DELETE CASCADE,
    "sessionType" VARCHAR(50) NOT NULL,
    "durationMin" INTEGER NOT NULL,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_study_sessions_userId_subjectId" ON "study_sessions"("userId", "subjectId");

-- -----------------------------------------------------------------------------
-- NOTIFICATIONS & ACTIVITY
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS "notifications" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "title" VARCHAR(255) NOT NULL,
    "message" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT FALSE,
    "metadata" JSONB,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_notifications_userId_isRead" ON "notifications"("userId", "isRead");

CREATE TABLE IF NOT EXISTS "user_activities" (
    "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "activity" VARCHAR(255) NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_user_activities_userId" ON "user_activities"("userId");
