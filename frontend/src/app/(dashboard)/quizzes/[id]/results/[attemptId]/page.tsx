'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Award,
  CheckCircle,
  XCircle,
  Clock,
  ArrowLeft,
  RotateCcw,
  BookOpen,
  Sparkles,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { quizService } from '../../../../../../services/quizService';
import { QuizAttempt } from '../../../../../../types/learning';

export default function QuizResultPage() {
  const params = useParams();
  const router = useRouter();
  const quizId = params.id as string;
  const attemptId = params.attemptId as string;

  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const loadAttempt = async () => {
      try {
        setIsLoading(true);
        const data = await quizService.getAttemptById(quizId, attemptId);
        setAttempt(data);
      } catch (err) {
        console.error('Failed to load quiz results', err);
      } finally {
        setIsLoading(false);
      }
    };

    if (quizId && attemptId) loadAttempt();
  }, [quizId, attemptId]);

  if (isLoading || !attempt || !attempt.quiz) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mb-3" />
        <p className="text-sm text-slate-500 font-medium">Calculating scorecard and citations...</p>
      </div>
    );
  }

  const { quiz, score, maxScore, percentage, timeSpentSec, answers = [] } = attempt;

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}m ${rem}s`;
  };

  const isPassing = percentage >= 70;
  const gradeColor =
    percentage >= 80
      ? 'text-emerald-600 bg-emerald-50 border-emerald-200'
      : percentage >= 60
      ? 'text-amber-600 bg-amber-50 border-amber-200'
      : 'text-rose-600 bg-rose-50 border-rose-200';

  const toggleExpand = (qId: string) => {
    setExpandedQuestions((prev) => ({
      ...prev,
      [qId]: !prev[qId],
    }));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      {/* Back button */}
      <div>
        <Link
          href="/quizzes"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Quiz Library
        </Link>
      </div>

      {/* Scorecard Hero Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm text-center relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50/50 rounded-full blur-3xl -z-0" />
        <div className="relative z-10 max-w-lg mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-white mb-4"
            style={{ backgroundColor: quiz.subject?.colorCode || '#6366F1' }}
          >
            {quiz.subject?.name}
          </div>

          <h1 className="text-2xl font-bold text-slate-900 mb-2">{quiz.title}</h1>
          <p className="text-xs text-slate-500 mb-6">Topic: {quiz.topic}</p>

          <div className="inline-flex flex-col items-center justify-center p-6 rounded-3xl border mb-6 shadow-sm min-w-[200px]"
            style={{ backgroundColor: percentage >= 80 ? '#F0FDF4' : percentage >= 60 ? '#FFFBEB' : '#FFF1F2' }}
          >
            <span className="text-5xl font-black tracking-tight"
              style={{ color: percentage >= 80 ? '#16A34A' : percentage >= 60 ? '#D97706' : '#E11D48' }}
            >
              {percentage}%
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mt-1">
              Score: {score} / {maxScore} Points
            </span>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 gap-4 max-w-xs mx-auto mb-6 text-xs text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-center gap-1.5">
              <Clock className="w-4 h-4 text-indigo-500" />
              <span>Time: <strong>{formatTime(timeSpentSec)}</strong></span>
            </div>
            <div className="flex items-center justify-center gap-1.5">
              <Award className="w-4 h-4 text-amber-500" />
              <span>Mastery: <strong>{isPassing ? 'Proficient' : 'Needs Review'}</strong></span>
            </div>
          </div>

          {/* Retake & Actions */}
          <div className="flex items-center justify-center gap-3">
            <Link
              href={`/quizzes/${quiz.id}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition shadow-md shadow-indigo-100"
            >
              <RotateCcw className="w-4 h-4" />
              Retake Quiz
            </Link>
            <Link
              href="/chat"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
            >
              <Sparkles className="w-4 h-4 text-indigo-600" />
              Ask AI Tutor About Missed Topics
            </Link>
          </div>
        </div>
      </div>

      {/* Question Breakdown Section */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center justify-between">
          <span>Question-by-Question Review</span>
          <span className="text-xs font-semibold text-slate-500">
            {answers.filter((a) => a.isCorrect).length} of {answers.length} Correct
          </span>
        </h2>

        {quiz.questions?.map((q, qIdx) => {
          const userAns = answers.find((a) => a.questionId === q.id);
          const isCorrect = !!userAns?.isCorrect;
          const correctOpt = q.options.find((opt) => opt.isCorrect);

          return (
            <div
              key={q.id}
              className={`bg-white rounded-2xl border p-5 transition shadow-sm ${
                isCorrect ? 'border-emerald-200' : 'border-rose-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex items-start gap-3">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {isCorrect ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  </span>
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                      Question {qIdx + 1}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">
                      {q.questionText}
                    </h3>
                  </div>
                </div>

                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wider ${
                    isCorrect
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  {isCorrect ? '+1 Point' : '0 Points'}
                </span>
              </div>

              {/* Options display */}
              <div className="space-y-2 mt-4 ml-9">
                {q.options.map((opt) => {
                  const isUserSelection =
                    userAns?.selectedOption === opt.id || userAns?.selectedOption === opt.optionText;
                  const isRightOption = opt.isCorrect;

                  let optClass = 'bg-slate-50/50 border-slate-200 text-slate-600';
                  if (isRightOption) {
                    optClass = 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold';
                  } else if (isUserSelection && !isRightOption) {
                    optClass = 'bg-rose-50 border-rose-300 text-rose-900 line-through';
                  }

                  return (
                    <div
                      key={opt.id}
                      className={`text-xs p-3 rounded-xl border flex items-center justify-between ${optClass}`}
                    >
                      <span>{opt.optionText}</span>
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                        {isRightOption && <span className="text-emerald-700">✓ Correct Answer</span>}
                        {isUserSelection && !isRightOption && (
                          <span className="text-rose-600">✗ Your Choice</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Explanation & Grounded Citation */}
              {q.explanation && (
                <div className="mt-4 ml-9 bg-indigo-50/60 rounded-xl p-3 border border-indigo-100 text-xs text-indigo-950">
                  <div className="flex items-center gap-1.5 font-bold text-indigo-900 mb-1">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Explanation & Course Citation</span>
                  </div>
                  <p className="leading-relaxed text-indigo-900/90">{q.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
