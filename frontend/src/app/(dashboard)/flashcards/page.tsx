'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Layers,
  Sparkles,
  Play,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus,
  Loader2,
  BookOpen,
  Filter,
} from 'lucide-react';
import { flashcardService } from '../../../services/flashcardService';
import { subjectService, Subject } from '../../../services/subjectService';
import { documentService, DocumentItem } from '../../../services/documentService';
import { FlashcardSetSummary } from '../../../types/learning';

export default function FlashcardsPage() {
  const [sets, setSets] = useState<FlashcardSetSummary[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalSubjectId, setModalSubjectId] = useState('');
  const [modalDocId, setModalDocId] = useState('');
  const [modalTitle, setModalTitle] = useState('');
  const [modalTopic, setModalTopic] = useState('');
  const [modalCount, setModalCount] = useState(10);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState('');

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [subjData, docData, setsData] = await Promise.all([
        subjectService.getAll(),
        documentService.getDocuments(),
        flashcardService.getSets(
          selectedSubjectFilter === 'ALL' ? undefined : selectedSubjectFilter
        ),
      ]);
      setSubjects(subjData);
      setDocuments(docData);
      setSets(setsData);
      if (subjData.length > 0 && !modalSubjectId) {
        setModalSubjectId(subjData[0].id);
      }
    } catch (err) {
      console.error('Failed to load flashcard decks', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedSubjectFilter]);

  const handleGenerateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalSubjectId) return;

    try {
      setIsGenerating(true);
      setGenerateError('');
      await flashcardService.generateSet({
        subjectId: modalSubjectId,
        documentId: modalDocId || undefined,
        title: modalTitle || undefined,
        topic: modalTopic || undefined,
        count: modalCount,
      });

      await loadData();
      setIsModalOpen(false);
      setModalTitle('');
      setModalTopic('');
      setModalDocId('');
    } catch (err: any) {
      setGenerateError(
        err.response?.data?.message ||
          'Failed to generate flashcard deck. Ensure notes have been uploaded and processed.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const totalDue = sets.reduce((sum, s) => sum + s.dueCount, 0);
  const totalCards = sets.reduce((sum, s) => sum + s.totalCards, 0);
  const subjectDocs = documents.filter((d) => d.subjectId === modalSubjectId);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Spaced Repetition Flashcards
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            SuperMemo SM-2 algorithm schedules reviews at optimal intervals for permanent retention.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-xl shadow-sm transition-all shadow-indigo-200"
        >
          <Sparkles className="w-4 h-4" />
          Generate AI Deck
        </button>
      </div>

      {/* Stats and Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Subject:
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
            <span className="text-slate-400 text-xs">Total Cards: </span>
            <span className="font-bold text-slate-800">{totalCards}</span>
          </div>
          <div>
            <span className="text-slate-400 text-xs">Due For Review: </span>
            <span className="font-bold text-amber-600">{totalDue} cards</span>
          </div>
        </div>
      </div>

      {/* Decks Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        </div>
      ) : sets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">No flashcard decks yet</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1 mb-6">
            Generate an active recall deck from your course materials to start spaced repetition study.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition"
          >
            <Plus className="w-4 h-4" />
            Create First Deck
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sets.map((deck) => (
            <div
              key={deck.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className="text-xs font-semibold px-2.5 py-1 rounded-full text-white"
                    style={{ backgroundColor: deck.subject?.colorCode || '#6366F1' }}
                  >
                    {deck.subject?.name}
                  </span>
                  {deck.dueCount > 0 ? (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                      {deck.dueCount} Due Today
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                      All Caught Up
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-slate-900 mb-1 line-clamp-1">
                  {deck.title}
                </h3>
                <p className="text-xs text-slate-500 mb-4 line-clamp-2">
                  {deck.description || 'Active recall study deck'}
                </p>

                <div className="space-y-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl mb-4 border border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <Layers className="w-3.5 h-3.5" /> Total Cards:
                    </span>
                    <span className="font-semibold text-slate-800">{deck.totalCards}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Mastered (Rep ≥ 3):
                    </span>
                    <span className="font-semibold text-emerald-600">{deck.masteredCount}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <Link
                  href={`/flashcards/${deck.id}/study`}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition shadow-sm"
                >
                  <Play className="w-3.5 h-3.5" />
                  {deck.dueCount > 0 ? `Study (${deck.dueCount} Due)` : 'Practice Deck'}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* AI Deck Generator Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100 relative">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Generate Flashcard Deck</h3>
                  <p className="text-xs text-slate-500">
                    Extracts high-yield concept-definition pairs from your notes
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

            <form onSubmit={handleGenerateDeck} className="space-y-4">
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

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Deck Title (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Chapter 3 Synapses & Potentials"
                  value={modalTitle}
                  onChange={(e) => setModalTitle(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-xl p-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Number of Cards:</span>
                  <span className="text-indigo-600 font-bold">{modalCount} cards</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="25"
                  step="1"
                  value={modalCount}
                  onChange={(e) => setModalCount(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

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
                      Generating Flashcards...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Generate Deck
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
