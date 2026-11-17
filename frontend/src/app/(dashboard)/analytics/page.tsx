'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  Award,
  Flame,
  HelpCircle,
  Layers,
  AlertTriangle,
  BookOpen,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Calendar,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { analyticsService } from '../../../services/analyticsService';
import {
  AnalyticsOverview,
  PerformanceHistoryPoint,
  SubjectMasteryItem,
  WeakTopic,
} from '../../../types/analytics';

export default function AnalyticsPage() {
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [performance, setPerformance] = useState<PerformanceHistoryPoint[]>([]);
  const [subjects, setSubjects] = useState<SubjectMasteryItem[]>([]);
  const [weakTopics, setWeakTopics] = useState<WeakTopic[]>([]);
  const [timeRange, setTimeRange] = useState<number>(30);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadAllAnalytics = async () => {
      try {
        setIsLoading(true);
        const [ovData, perfData, subjData, weakData] = await Promise.all([
          analyticsService.getOverview(),
          analyticsService.getPerformance(timeRange),
          analyticsService.getSubjectMastery(),
          analyticsService.getWeakTopics(),
        ]);
        setOverview(ovData);
        setPerformance(perfData);
        setSubjects(subjData);
        setWeakTopics(weakData);
      } catch (err) {
        console.error('Failed to load analytics', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadAllAnalytics();
  }, [timeRange]);

  if (isLoading || !overview) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mb-3" />
        <p className="text-sm text-slate-500 font-medium">Aggregating empirical learning telemetry...</p>
      </div>
    );
  }

  const formatStudyTime = (secs: number) => {
    const hours = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Learning Analytics & Knowledge Gaps
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Empirical telemetry tracking active recall mastery, study retention, and weak topics.
          </p>
        </div>

        {/* Time range selector */}
        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-semibold">
          {[
            { label: 'Last 7 Days', value: 7 },
            { label: 'Last 30 Days', value: 30 },
            { label: 'Last 90 Days', value: 90 },
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setTimeRange(item.value)}
              className={`px-3 py-1.5 rounded-lg transition ${
                timeRange === item.value
                  ? 'bg-white text-indigo-600 shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Overall Topic Mastery */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Overall Mastery
            </span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-black text-slate-900">
              {overview.overallMastery}%
            </span>
            <span className="text-xs font-semibold text-slate-500">
              {overview.totalTopicsTracked} topics tracked
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                overview.overallMastery >= 70 ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
              style={{ width: `${Math.min(overview.overallMastery, 100)}%` }}
            />
          </div>
        </div>

        {/* Study Streak */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Study Streak
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-black text-slate-900">
              {overview.streakDays}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              day{overview.streakDays === 1 ? '' : 's'} active
            </span>
          </div>
          <p className="text-xs text-slate-500 truncate">
            {overview.streakDays > 0 ? '🔥 Great momentum! Keep it going.' : 'Take a quiz today to start!'}
          </p>
        </div>

        {/* Quiz Accuracy */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Quiz Accuracy
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <HelpCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-black text-slate-900">
              {overview.avgQuizScore}%
            </span>
            <span className="text-xs font-semibold text-slate-500">
              avg score
            </span>
          </div>
          <p className="text-xs text-slate-500">
            {overview.totalQuizAttempts} total quiz attempt{overview.totalQuizAttempts === 1 ? '' : 's'}
          </p>
        </div>

        {/* Spaced Repetition Flashcards */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Spaced Repetition
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-black text-slate-900">
              {overview.masteredFlashcards}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              / {overview.totalFlashcards} mastered
            </span>
          </div>
          <p className="text-xs text-slate-500">
            {overview.dueFlashcards > 0 ? (
              <span className="text-amber-600 font-semibold">{overview.dueFlashcards} card{overview.dueFlashcards > 1 ? 's' : ''} due today</span>
            ) : (
              <span className="text-emerald-600 font-semibold">All cards caught up</span>
            )}
          </p>
        </div>
      </div>

      {/* Weak Topic Detection & Remediation Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Empirical Weak-Topic Detection
              </h2>
              <p className="text-xs text-slate-500">
                Topics scoring under 70% threshold automatically flagged for remediation
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
            {weakTopics.length} Area{weakTopics.length === 1 ? '' : 's'} Flagged
          </span>
        </div>

        {weakTopics.length === 0 ? (
          <div className="bg-emerald-50/60 rounded-3xl border border-emerald-200 p-8 text-center">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-emerald-950">No Knowledge Gaps Detected!</h3>
            <p className="text-xs text-emerald-700 max-w-md mx-auto mt-1">
              Every topic you have practiced maintains a mastery score of 70% or higher. Keep up the high retention rate!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {weakTopics.map((wt) => (
              <div
                key={wt.id}
                className="bg-white rounded-3xl border border-rose-200 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className="text-xs font-semibold px-2.5 py-1 rounded-full text-white"
                      style={{ backgroundColor: wt.colorCode || '#6366F1' }}
                    >
                      {wt.subjectName}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                      Mastery: {wt.masteryScore}%
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mb-2">
                    {wt.topicName}
                  </h3>

                  {/* Progress bar vs 70% target */}
                  <div className="space-y-1 mb-4">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>Current: <strong>{wt.masteryScore}%</strong></span>
                      <span className="text-emerald-700 font-semibold">Target: 70%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden relative">
                      <div
                        className="bg-rose-500 h-full rounded-full transition-all"
                        style={{ width: `${Math.min(wt.masteryScore, 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Recommended Reading */}
                  {wt.recommendedDocs.length > 0 && (
                    <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100 mb-4 text-xs text-slate-600">
                      <span className="font-bold text-slate-700 flex items-center gap-1.5 mb-2">
                        <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                        Recommended Course Documents:
                      </span>
                      <div className="space-y-1">
                        {wt.recommendedDocs.map((doc) => (
                          <div
                            key={doc.id}
                            className="flex items-center justify-between text-slate-700 font-medium"
                          >
                            <span className="truncate max-w-[240px]">• {doc.title}</span>
                            <span className="text-[10px] text-slate-400">
                              {doc.pageCount} pgs
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Remediation Action Buttons */}
                <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                  <Link
                    href={`/quizzes?subjectId=${wt.subjectId}&topic=${encodeURIComponent(wt.topicName)}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition shadow-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Targeted Practice Quiz
                  </Link>
                  <Link
                    href="/chat"
                    className="inline-flex items-center justify-center gap-1 px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition"
                    title="Ask AI Tutor"
                  >
                    Ask AI Tutor
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Visual Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance Over Time Chart */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Quiz Accuracy Trend Over Time
              </h3>
              <p className="text-xs text-slate-400">
                Daily average quiz performance percentages
              </p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>

          <div className="h-64 w-full">
            {performance.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 text-xs">
                <Calendar className="w-8 h-8 mb-2 opacity-30" />
                No quiz history in the selected timeframe
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={performance} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366F1" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <ReferenceLine y={70} stroke="#10B981" strokeDasharray="3 3" label={{ value: 'Target 70%', fill: '#10B981', fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="averageScore"
                    name="Score %"
                    stroke="#6366F1"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#scoreGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Subject Mastery Comparison Chart */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Subject Mastery Comparison
              </h3>
              <p className="text-xs text-slate-400">
                Average proficiency scores across enrolled subjects
              </p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>

          <div className="h-64 w-full">
            {subjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 text-xs">
                <BookOpen className="w-8 h-8 mb-2 opacity-30" />
                No subjects created yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjects} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="subjectName" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <ReferenceLine y={70} stroke="#10B981" strokeDasharray="3 3" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="masteryScore"
                    name="Mastery %"
                    fill="#3B82F6"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
