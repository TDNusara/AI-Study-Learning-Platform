'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  HelpCircle,
  Clock,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Send,
  Flag,
} from 'lucide-react';
import { quizService } from '../../../../services/quizService';
import { Quiz, QuizQuestion } from '../../../../types/learning';

export default function TakeQuizPage() {
  const params = useParams();
  const router = useRouter();
  const quizId = params.id as string;

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeSpentSec, setTimeSpentSec] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);

  // Timer interval
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeSpentSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch Quiz
  useEffect(() => {
    const loadQuiz = async () => {
      try {
        setIsLoading(true);
        const data = await quizService.getQuizById(quizId);
        setQuiz(data);
      } catch (err) {
        console.error('Failed to load quiz', err);
      } finally {
        setIsLoading(false);
      }
    };
    if (quizId) loadQuiz();
  }, [quizId]);

  if (isLoading || !quiz) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mb-3" />
        <p className="text-sm text-slate-500 font-medium">Preparing your academic quiz...</p>
      </div>
    );
  }

  const questions: QuizQuestion[] = quiz.questions || [];
  const currentQ = questions[currentIdx];
  const total = questions.length;
  const answeredCount = Object.keys(answers).filter((k) => !!answers[k]?.trim()).length;
  const progressPercent = total > 0 ? ((currentIdx + 1) / total) * 100 : 0;

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  const handleSelectOption = (questionId: string, value: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
  };

  const handleSubmitQuiz = async () => {
    try {
      setIsSubmitting(true);
      const formattedAnswers = questions.map((q) => ({
        questionId: q.id,
        selectedOption: answers[q.id] || '',
      }));

      const attempt = await quizService.submitAttempt(quizId, {
        timeSpentSec,
        answers: formattedAnswers,
      });

      router.push(`/quizzes/${quizId}/results/${attempt.id}`);
    } catch (err) {
      console.error('Submission failed', err);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Top Header Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/quizzes"
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <span
              className="text-[11px] font-bold px-2 py-0.5 rounded text-white inline-block mb-0.5"
              style={{ backgroundColor: quiz.subject?.colorCode || '#6366F1' }}
            >
              {quiz.subject?.name}
            </span>
            <h1 className="text-sm font-bold text-slate-900 truncate max-w-sm sm:max-w-md">
              {quiz.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold">
          <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700">
            <Clock className="w-4 h-4 text-indigo-600" />
            <span>{formatTime(timeSpentSec)}</span>
          </div>

          <div className="hidden sm:block text-slate-500">
            Answered: <strong className="text-slate-900">{answeredCount}</strong> / {total}
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
        <div
          className="bg-indigo-600 h-full transition-all duration-300 rounded-full"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Question Tracker Bubbles */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {questions.map((q, idx) => {
          const isAnswered = !!answers[q.id]?.trim();
          const isCurrent = idx === currentIdx;
          return (
            <button
              key={q.id}
              onClick={() => setCurrentIdx(idx)}
              className={`w-8 h-8 rounded-xl text-xs font-bold transition shrink-0 flex items-center justify-center ${
                isCurrent
                  ? 'bg-indigo-600 text-white ring-2 ring-indigo-200'
                  : isAnswered
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                  : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {/* Active Question Card */}
      {currentQ && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold tracking-wider uppercase text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">
              Question {currentIdx + 1} of {total}
            </span>
            <span className="text-xs font-medium text-slate-400">
              {currentQ.questionType === 'MULTIPLE_CHOICE'
                ? 'Multiple Choice'
                : currentQ.questionType === 'TRUE_FALSE'
                ? 'True / False'
                : 'Short Answer'}
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug mb-6">
            {currentQ.questionText}
          </h2>

          {/* Answer Options */}
          {currentQ.questionType === 'SHORT_ANSWER' ? (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500">Type your answer:</label>
              <textarea
                rows={4}
                value={answers[currentQ.id] || ''}
                onChange={(e) => handleSelectOption(currentQ.id, e.target.value)}
                placeholder="Type your explanation or concise answer here..."
                className="w-full text-sm border border-slate-200 rounded-2xl p-4 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
              />
            </div>
          ) : (
            <div className="space-y-3">
              {currentQ.options.map((opt, optIdx) => {
                const isSelected = answers[currentQ.id] === opt.id || answers[currentQ.id] === opt.optionText;
                const letter = String.fromCharCode(65 + optIdx);

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(currentQ.id, opt.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center gap-3.5 ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-200'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 bg-white'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 transition ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {currentQ.questionType === 'TRUE_FALSE' ? (optIdx === 0 ? 'T' : 'F') : letter}
                    </span>
                    <span className="text-sm font-medium text-slate-800 flex-1">
                      {opt.optionText}
                    </span>
                    {isSelected && <CheckCircle className="w-5 h-5 text-indigo-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          {/* Navigation Controls */}
          <div className="flex items-center justify-between pt-8 mt-8 border-t border-slate-100">
            <button
              onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
              disabled={currentIdx === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition disabled:opacity-30"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </button>

            {currentIdx < total - 1 ? (
              <button
                onClick={() => setCurrentIdx((prev) => Math.min(total - 1, prev + 1))}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition shadow-sm"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => setShowConfirmSubmit(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow-md shadow-emerald-200"
              >
                <Send className="w-4 h-4" />
                Finish & Submit
              </button>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirmSubmit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-100 text-center">
            <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Submit Your Quiz?</h3>
            <p className="text-xs text-slate-500 mb-6">
              You have answered <strong>{answeredCount}</strong> of <strong>{total}</strong> questions.
              {answeredCount < total && ' Unanswered questions will be marked as incorrect.'}
            </p>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmSubmit(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Review Answers
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleSubmitQuiz}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow-md shadow-emerald-200 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Grading Quiz...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Confirm Submit
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
