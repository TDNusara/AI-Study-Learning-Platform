'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  HelpCircle,
  Plus,
  Play,
  Award,
  Clock,
  Sparkles,
  BookOpen,
  Filter,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { quizService } from '../../../services/quizService';
import { subjectService, Subject } from '../../../services/subjectService';
import { documentService, DocumentItem } from '../../../services/documentService';
import { Quiz, Difficulty, QuestionType } from '../../../types/learning';

export default function QuizzesPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalSubjectId, setModalSubjectId] = useState('');
  const [modalDocId, setModalDocId] = useState('');
  const [modalTopic, setModalTopic] = useState('');
  const [modalDifficulty, setModalDifficulty] = useState<Difficulty>('MEDIUM');
  const [modalCount, setModalCount] = useState(5);
  const [modalTypes, setModalTypes] = useState<QuestionType[]>([
    'MULTIPLE_CHOICE',
    'TRUE_FALSE',
  ]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState('');

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [subjData, docData, quizData] = await Promise.all([
        subjectService.getAll(),
        documentService.getDocuments(),
        quizService.getQuizzes(
          selectedSubjectFilter === 'ALL' ? undefined : selectedSubjectFilter
        ),
      ]);
      setSubjects(subjData);
      setDocuments(docData);
      setQuizzes(quizData);
      if (subjData.length > 0 && !modalSubjectId) {
        setModalSubjectId(subjData[0].id);
      }
    } catch (err) {
      console.error('Failed to load quizzes', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedSubjectFilter]);

  const handleGenerateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalSubjectId) return;

    try {
      setIsGenerating(true);
      setGenerateError('');
      const newQuiz = await quizService.generateQuiz({
        subjectId: modalSubjectId,
        documentId: modalDocId || undefined,
        topic: modalTopic || undefined,
        difficulty: modalDifficulty,
        questionCount: modalCount,
        questionTypes: modalTypes,
      });

      setQuizzes([newQuiz, ...quizzes]);
      setIsModalOpen(false);
      // Reset optional fields
      setModalTopic('');
      setModalDocId('');
    } catch (err: any) {
      setGenerateError(
        err.response?.data?.message ||
          'Failed to generate quiz. Make sure you have uploaded and processed notes for this subject.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleQuestionType = (type: QuestionType) => {
    if (modalTypes.includes(type)) {
      if (modalTypes.length > 1) {
        setModalTypes(modalTypes.filter((t) => t !== type));
      }
    } else {
      setModalTypes([...modalTypes, type]);
    }
  };

  // Filtered documents for modal
  const subjectDocs = documents.filter((d) => d.subjectId === modalSubjectId);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Interactive AI Quizzes
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Active recall tests generated directly from your uploaded lecture notes and textbooks.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-xl shadow-sm transition-all shadow-indigo-200"
        >
          <Sparkles className="w-4 h-4" />
          Generate AI Quiz
        </button>
      </div>

      {/* Filter and stats row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Filter Subject:
          </span>
          <select
            value={selectedSubjectFilter}
            onChange={(e) => setSelectedSubjectFilter(e.target.value)}
            className="text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-700"
          >
            <option value="ALL">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-6 text-sm">
          <div>
            <span className="text-slate-400 text-xs">Total Quizzes: </span>
            <span className="font-bold text-slate-800">{quizzes.length}</span>
          </div>
          <div>
            <span className="text-slate-400 text-xs">Completed Attempts: </span>
            <span className="font-bold text-indigo-600">
              {quizzes.reduce((acc, q) => acc + (q.attempts?.length || 0), 0)}
            </span>
          </div>
        </div>
      </div>

      {/* Quizzes List */}
      {isLoading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        </div>
      ) : quizzes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <HelpCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">No quizzes generated yet</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1 mb-6">
            Generate your first quiz from your course notes to test your understanding with active recall.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition"
          >
            <Plus className="w-4 h-4" />
            Create First Quiz
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {quizzes.map((quiz) => {
            const latestAttempt = quiz.attempts?.[0];
            const difficultyColor =
              quiz.difficulty === 'EASY'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : quiz.difficulty === 'MEDIUM'
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-rose-50 text-rose-700 border-rose-200';

            return (
              <div
                key={quiz.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  {/* Top badges */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className="text-xs font-semibold px-2.5 py-1 rounded-full text-white"
                      style={{ backgroundColor: quiz.subject?.colorCode || '#6366F1' }}
                    >
                      {quiz.subject?.name}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border uppercase tracking-wider ${difficultyColor}`}
                    >
                      {quiz.difficulty}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mb-1 line-clamp-1">
                    {quiz.title}
                  </h3>
                  <p className="text-xs text-slate-500 mb-4 line-clamp-2">
                    Topic: {quiz.topic}
                  </p>

                  <div className="space-y-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl mb-4 border border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <HelpCircle className="w-3.5 h-3.5" /> Questions:
                      </span>
                      <span className="font-semibold text-slate-800">{quiz.totalQuestions}</span>
                    </div>
                    {quiz.document && (
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-slate-500">
                          <BookOpen className="w-3.5 h-3.5" /> Material:
                        </span>
                        <span className="font-medium text-slate-700 truncate max-w-[150px]">
                          {quiz.document.title}
                        </span>
                      </div>
                    )}
                    {latestAttempt && (
                      <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                        <span className="flex items-center gap-1.5 text-slate-500">
                          <Award className="w-3.5 h-3.5 text-amber-500" /> Latest Score:
                        </span>
                        <span
                          className={`font-bold ${
                            latestAttempt.percentage >= 80
                              ? 'text-emerald-600'
                              : latestAttempt.percentage >= 60
                              ? 'text-amber-600'
                              : 'text-rose-600'
                          }`}
                        >
                          {latestAttempt.percentage}% ({latestAttempt.score}/{latestAttempt.maxScore})
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card actions */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <Link
                    href={`/quizzes/${quiz.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {latestAttempt ? 'Retake Quiz' : 'Start Quiz'}
                  </Link>
                  {latestAttempt && (
                    <Link
                      href={`/quizzes/${quiz.id}/results/${latestAttempt.id}`}
                      className="inline-flex items-center justify-center px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition"
                    >
                      Scorecard
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* AI Quiz Generator Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100 relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Generate AI Quiz</h3>
                  <p className="text-xs text-slate-500">
                    Creates questions with document-grounded explanations
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1"
              >
                ✕
              </button>
            </div>

            {generateError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{generateError}</span>
              </div>
            )}

            <form onSubmit={handleGenerateQuiz} className="space-y-4">
              {/* Subject */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Subject *
                </label>
                <select
                  required
                  value={modalSubjectId}
                  onChange={(e) => {
                    setModalSubjectId(e.target.value);
                    setModalDocId('');
                  }}
                  className="w-full text-sm border border-slate-200 rounded-xl p-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Document (optional) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Scope to Document (Optional)
                </label>
                <select
                  value={modalDocId}
                  onChange={(e) => setModalDocId(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-xl p-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="">All Subject Documents</option>
                  {subjectDocs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title} ({d.pageCount} pages)
                    </option>
                  ))}
                </select>
              </div>

              {/* Topic */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Topic / Sub-topic Focus (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Synaptic Plasticity, Chapter 4, Newton's 2nd Law"
                  value={modalTopic}
                  onChange={(e) => setModalTopic(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-xl p-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              {/* Difficulty */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Difficulty Level
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['EASY', 'MEDIUM', 'HARD'] as Difficulty[]).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setModalDifficulty(diff)}
                      className={`py-2 text-xs font-semibold rounded-xl border transition ${
                        modalDifficulty === diff
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              {/* Number of Questions */}
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Questions Count:</span>
                  <span className="text-indigo-600 font-bold">{modalCount} questions</span>
                </div>
                <input
                  type="range"
                  min="3"
                  max="15"
                  step="1"
                  value={modalCount}
                  onChange={(e) => setModalCount(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              {/* Question Types */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Question Formats
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'MULTIPLE_CHOICE' as QuestionType, label: 'Multiple Choice (MCQ)' },
                    { id: 'TRUE_FALSE' as QuestionType, label: 'True / False' },
                    { id: 'SHORT_ANSWER' as QuestionType, label: 'Short Answer' },
                  ].map((qt) => {
                    const active = modalTypes.includes(qt.id);
                    return (
                      <button
                        key={qt.id}
                        type="button"
                        onClick={() => toggleQuestionType(qt.id)}
                        className={`text-xs px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 transition ${
                          active
                            ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                            : 'bg-white border-slate-200 text-slate-500'
                        }`}
                      >
                        {active && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {qt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGenerating || !modalSubjectId}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition disabled:opacity-50 shadow-md shadow-indigo-100"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Synthesizing Quiz...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Generate Quiz
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
