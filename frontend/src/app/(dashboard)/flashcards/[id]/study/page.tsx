'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Layers,
  ArrowLeft,
  RotateCw,
  Sparkles,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Calendar,
  Zap,
} from 'lucide-react';
import { flashcardService } from '../../../../../services/flashcardService';
import { FlashcardSetDetail, Flashcard } from '../../../../../types/learning';

export default function StudyFlashcardsPage() {
  const params = useParams();
  const router = useRouter();
  const setId = params.id as string;

  const [setDetail, setSetDetail] = useState<FlashcardSetDetail | null>(null);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRating, setIsRating] = useState(false);
  const [studyCompleted, setStudyCompleted] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);

  useEffect(() => {
    const loadSet = async () => {
      try {
        setIsLoading(true);
        const data = await flashcardService.getSetById(setId);
        setSetDetail(data);
        setCards(data.flashcards || []);
      } catch (err) {
        console.error('Failed to load flashcard deck', err);
      } finally {
        setIsLoading(false);
      }
    };

    if (setId) loadSet();
  }, [setId]);

  const currentCard = cards[currentIdx];

  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => !prev);
  }, []);

  const handleRate = useCallback(
    async (rating: number) => {
      if (!currentCard || isRating) return;

      try {
        setIsRating(true);
        await flashcardService.reviewCard(currentCard.id, rating);
        setReviewedCount((prev) => prev + 1);

        setIsFlipped(false);
        setShowHint(false);

        if (currentIdx + 1 < cards.length) {
          setCurrentIdx((prev) => prev + 1);
        } else {
          setStudyCompleted(true);
        }
      } catch (err) {
        console.error('Failed to submit SM-2 review rating', err);
      } finally {
        setIsRating(false);
      }
    },
    [currentCard, isRating, currentIdx, cards.length]
  );

  // Keyboard shortcut handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (studyCompleted) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleFlip();
      } else if (isFlipped) {
        if (['1', '2', '3', '4', '5'].includes(e.key)) {
          e.preventDefault();
          handleRate(Number(e.key));
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleFlip, isFlipped, handleRate, studyCompleted]);

  if (isLoading || !setDetail) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mb-3" />
        <p className="text-sm text-slate-500 font-medium">Preparing active recall deck...</p>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="max-w-md mx-auto text-center py-16 bg-white rounded-3xl border border-slate-200 p-8">
        <Layers className="w-12 h-12 text-slate-400 mx-auto mb-4" />
        <h2 className="text-lg font-bold text-slate-900 mb-2">No flashcards in this deck</h2>
        <Link
          href="/flashcards"
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Flashcards
        </Link>
      </div>
    );
  }

  const total = cards.length;
  const progressPercent = ((currentIdx + (studyCompleted ? 1 : 0)) / total) * 100;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <Link
          href="/flashcards"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Exit Study Mode
        </Link>
        <span className="text-xs font-bold text-slate-500">
          Card {Math.min(currentIdx + 1, total)} of {total}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
        <div
          className="bg-indigo-600 h-full transition-all duration-300 rounded-full"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {studyCompleted ? (
        /* Study Completed Screen */
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 text-center shadow-sm">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-sm">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Session Complete!</h2>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mb-8">
            You reviewed <strong>{reviewedCount}</strong> flashcards. The SM-2 spaced repetition
            algorithm has recalculated your optimal review dates.
          </p>

          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => {
                setCurrentIdx(0);
                setIsFlipped(false);
                setStudyCompleted(false);
                setReviewedCount(0);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition shadow-md shadow-indigo-100"
            >
              <RotateCw className="w-4 h-4" />
              Practice Again
            </button>
            <Link
              href="/flashcards"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
            >
              Back to Decks
            </Link>
          </div>
        </div>
      ) : (
        /* Active Flashcard Study Card */
        <div className="space-y-6">
          {/* Flashcard container with flip animation */}
          <div
            onClick={handleFlip}
            className={`min-h-[320px] sm:min-h-[360px] bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 shadow-sm cursor-pointer hover:shadow-md transition-all flex flex-col justify-between select-none relative ${
              isFlipped ? 'border-indigo-300 bg-indigo-50/20' : ''
            }`}
          >
            {/* Top card metadata */}
            <div className="flex items-center justify-between">
              <span
                className="text-[11px] font-bold px-2.5 py-1 rounded-full text-white"
                style={{ backgroundColor: setDetail.subject?.colorCode || '#6366F1' }}
              >
                {setDetail.subject?.name}
              </span>
              <span className="text-xs font-semibold text-slate-400">
                {isFlipped ? 'Answer (Click to flip back)' : 'Prompt (Click or Space to reveal)'}
              </span>
            </div>

            {/* Main card content */}
            <div className="py-8 text-center">
              {!isFlipped ? (
                <div>
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                    {currentCard?.front}
                  </h3>
                  {currentCard?.hint && (
                    <div className="mt-4">
                      {showHint ? (
                        <p className="text-xs text-amber-700 bg-amber-50 inline-block px-3 py-1.5 rounded-lg border border-amber-200">
                          💡 Hint: {currentCard.hint}
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowHint(true);
                          }}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 underline"
                        >
                          Show Hint
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    Correct Concept:
                  </p>
                  <p className="text-lg sm:text-xl font-medium text-slate-900 leading-relaxed max-w-lg mx-auto">
                    {currentCard?.back}
                  </p>
                  {currentCard?.hint && (
                    <p className="text-xs text-slate-500 italic pt-2">
                      Source: {currentCard.hint}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Bottom flip prompt */}
            <div className="text-center text-xs text-slate-400 font-medium">
              {!isFlipped ? 'Press Space or Click to flip' : 'Rate your recall below to schedule'}
            </div>
          </div>

          {/* SM-2 Spaced Repetition Rating Buttons */}
          {isFlipped && (
            <div className="space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <div className="text-center text-xs font-semibold text-slate-500">
                How well did you recall this concept?
              </div>
              <div className="grid grid-cols-5 gap-2">
                {[
                  { rating: 1, label: 'Again', sub: '< 1 day', color: 'hover:bg-rose-50 border-rose-200 text-rose-700' },
                  { rating: 2, label: 'Hard', sub: '1 day', color: 'hover:bg-amber-50 border-amber-200 text-amber-700' },
                  { rating: 3, label: 'Good', sub: 'Standard', color: 'hover:bg-indigo-50 border-indigo-200 text-indigo-700' },
                  { rating: 4, label: 'Easy', sub: '+Bonus', color: 'hover:bg-teal-50 border-teal-200 text-teal-700' },
                  { rating: 5, label: 'Perfect', sub: 'Optimal', color: 'hover:bg-emerald-50 border-emerald-200 text-emerald-700' },
                ].map((btn) => (
                  <button
                    key={btn.rating}
                    type="button"
                    disabled={isRating}
                    onClick={() => handleRate(btn.rating)}
                    className={`p-3 bg-white border rounded-2xl text-center transition flex flex-col items-center justify-center shadow-sm ${btn.color} disabled:opacity-50`}
                  >
                    <span className="text-xs font-bold leading-tight">{btn.label}</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">{btn.sub}</span>
                    <span className="text-[10px] font-mono text-slate-300 mt-1">[{btn.rating}]</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
