'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  BookOpen, 
  BrainCircuit, 
  CheckCircle2, 
  FileText, 
  HelpCircle, 
  Sparkles, 
  TrendingUp, 
  Layers, 
  ArrowRight,
  ShieldCheck,
  Server
} from 'lucide-react';

interface BackendHealth {
  success: boolean;
  message: string;
  uptimeSeconds?: number;
  environment?: string;
  timestamp?: string;
}

export default function HomePage() {
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkBackendStatus = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/health');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setHealth(data);
      } catch (err: any) {
        setError(err.message || 'Unable to reach backend service');
      } finally {
        setLoading(false);
      }
    };

    checkBackendStatus();
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
              <BrainCircuit className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900">
                CogniStudy <span className="text-blue-600">AI</span>
              </span>
              <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
                Phase 1 Active
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium sm:flex">
              <Server className="h-3.5 w-3.5 text-slate-500" />
              <span>Backend Status:</span>
              {loading ? (
                <span className="text-amber-600">Connecting...</span>
              ) : health?.success ? (
                <span className="flex items-center gap-1 text-emerald-600">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Online
                </span>
              ) : (
                <span className="text-rose-600">Offline ({error})</span>
              )}
            </div>

            <Link
              href="/login"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition hidden sm:inline-flex"
            >
              Sign In
            </Link>

            <Link
              href="/register"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-6 pt-16 pb-12 text-center lg:pt-24">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-sm font-medium text-blue-800 shadow-sm">
          <Sparkles className="h-4 w-4 text-blue-600" />
          <span>Next-Gen RAG Architecture Grounded in Your Course Materials</span>
        </div>

        <h1 className="mt-8 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl text-slate-900">
          Transform Your Course Slides Into{' '}
          <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Verifiable Mastery
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 leading-relaxed">
          Upload PDFs, slides, and notes. Ask questions with instant page citations, generate interactive quizzes, practice with spaced repetition flashcards, and uncover your exact weak spots.
        </p>

        {/* CTA Buttons */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-blue-500/25 hover:bg-blue-700 transition"
          >
            <span>Start Learning Free</span>
            <ArrowRight className="h-5 w-5" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-base font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition"
          >
            <span>Log In to Account</span>
          </Link>
        </div>

        {/* System Diagnostics Card */}
        <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm text-left">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Phase 1 System Health Check
            </div>
            <span className="text-xs text-slate-500">Node.js Express + Next.js</span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
            <div className="rounded-lg bg-slate-50 p-3">
              <span className="text-slate-500 block">Frontend Next.js:</span>
              <span className="font-semibold text-slate-800">v14.2 (App Router)</span>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <span className="text-slate-500 block">Express REST API:</span>
              <span className="font-semibold text-slate-800">
                {health?.success ? 'Operational (Port 5000)' : 'Awaiting Server Startup'}
              </span>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <span className="text-slate-500 block">Vector Database:</span>
              <span className="font-semibold text-slate-800">PostgreSQL + pgvector</span>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <span className="text-slate-500 block">RAG Strategy:</span>
              <span className="font-semibold text-slate-800">Hybrid Search (Vector + FTS)</span>
            </div>
          </div>
        </div>
      </section>

      {/* Core Architectural Pillars */}
      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="text-center mb-12">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Complete Educational Engine Modules
          </h2>
          <p className="mt-2 text-slate-600">
            Engineered for high-retention active study and verifiable answers
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Card 1 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <FileText className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">RAG Document Ingestion</h3>
            <p className="mt-2 text-sm text-slate-600">
              Asynchronous worker pipelines extract text, chunk content with token awareness, and persist high-dimensional vector embeddings in PostgreSQL.
            </p>
          </div>

          {/* Card 2 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
              <HelpCircle className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">AI Study Assistant</h3>
            <p className="mt-2 text-sm text-slate-600">
              Ask deep questions across your lecture notes. Every response includes verifiable citation cards pointing directly to the source page.
            </p>
          </div>

          {/* Card 3 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Objective Quiz Engine</h3>
            <p className="mt-2 text-sm text-slate-600">
              Generate multiple-choice and true/false assessments directly from uploaded materials with automatic scoring and in-depth explanations.
            </p>
          </div>

          {/* Card 4 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
              <Layers className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Spaced Repetition (SM-2)</h3>
            <p className="mt-2 text-sm text-slate-600">
              Automated flashcards powered by the SuperMemo SM-2 algorithm calculate optimal review intervals to guarantee long-term retention.
            </p>
          </div>

          {/* Card 5 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <TrendingUp className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Empirical Weak-Topic Detection</h3>
            <p className="mt-2 text-sm text-slate-600">
              Quiz attempts feed a continuous learning analytics engine that flags weak syllabus topics and recommends targeted review materials.
            </p>
          </div>

          {/* Card 6 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <BookOpen className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Hierarchical Organization</h3>
            <p className="mt-2 text-sm text-slate-600">
              Organize study sessions by academic term and subject, isolating confidential notes and allowing targeted subject-wide queries.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
        <p>AI Study & Learning Platform &bull; Professional Portfolio Engineering Project</p>
      </footer>
    </main>
  );
}
