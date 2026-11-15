'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  BookOpen, 
  FileText, 
  CheckCircle2, 
  Layers, 
  ArrowRight, 
  Plus, 
  MessageSquare,
  Sparkles,
  TrendingUp,
  Clock
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { subjectService } from '@/services/subjectService';
import { Subject } from '@/types/subject';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const data = await subjectService.getAll();
        setSubjects(data);
      } catch (err) {
        // Handled silently or empty state
      } finally {
        setLoading(false);
      }
    };

    fetchSubjects();
  }, []);

  const totalDocuments = subjects.reduce((acc, sub) => acc + (sub._count?.documents || 0), 0);
  const totalQuizzes = subjects.reduce((acc, sub) => acc + (sub._count?.quizzes || 0), 0);
  const totalFlashcards = subjects.reduce((acc, sub) => acc + (sub._count?.flashcardSets || 0), 0);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Top Banner / Welcome */}
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Study Workspace</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Welcome back, {user?.firstName}!
            </h1>
            <p className="text-blue-100 text-sm max-w-xl">
              Your personalized course materials are ready. Review flashcards, query your documents, or test your retention with AI quizzes.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/subjects"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-600 shadow-sm hover:bg-blue-50 transition"
            >
              <Plus className="h-4 w-4" />
              Manage Subjects
            </Link>
          </div>
        </div>
      </div>

      {/* Metric Stat Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {/* Card 1 */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Subjects</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{subjects.length}</p>
          <span className="text-xs text-slate-500 mt-1 block">Active academic courses</span>
        </div>

        {/* Card 2 */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Documents</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{totalDocuments}</p>
          <span className="text-xs text-slate-500 mt-1 block">Ingested for RAG</span>
        </div>

        {/* Card 3 */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">AI Quizzes</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{totalQuizzes}</p>
          <span className="text-xs text-slate-500 mt-1 block">Generated assessments</span>
        </div>

        {/* Card 4 */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Flashcard Sets</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-purple-600">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{totalFlashcards}</p>
          <span className="text-xs text-slate-500 mt-1 block">Spaced repetition (SM-2)</span>
        </div>
      </div>

      {/* Subjects Overview Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">Your Subjects</h2>
            <p className="text-xs text-slate-500">Select a course to view notes, flashcards, or take a quiz</p>
          </div>
          <Link
            href="/subjects"
            className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-36 rounded-2xl border border-slate-200 bg-white p-6 animate-pulse" />
            ))}
          </div>
        ) : subjects.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mb-4">
              <BookOpen className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">No subjects created yet</h3>
            <p className="mt-1 text-sm text-slate-500 max-w-sm">
              Create your first subject (e.g. "Distributed Systems" or "Computer Architecture") to start uploading notes.
            </p>
            <Link
              href="/subjects"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition"
            >
              <Plus className="h-4 w-4" />
              Create First Subject
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.slice(0, 6).map((sub) => (
              <div
                key={sub.id}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: sub.colorCode }}
                    />
                    <span className="text-[11px] font-medium text-slate-400">
                      {sub._count?.documents || 0} Docs
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-blue-600 transition">
                    {sub.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                    {sub.description || 'No description provided'}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
                  <span className="text-slate-500">
                    {sub._count?.quizzes || 0} Quizzes &bull; {sub._count?.flashcardSets || 0} Decks
                  </span>
                  <Link
                    href={`/subjects`}
                    className="font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
                  >
                    Open
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
