/**
 * SuperMemo SM-2 Spaced Repetition Algorithm
 * 
 * References:
 * - P. A. Wozniak, "Optimization of learning" (1990)
 * - Quality of response: 0-5
 *   5: Perfect response
 *   4: Correct response after a hesitation
 *   3: Correct response recalled with serious difficulty
 *   2: Incorrect response; where the correct one seemed easy to recall
 *   1: Incorrect response; the correct one remembered
 *   0: Complete blackout
 */

export interface SM2Input {
  repetitions: number;
  easinessFactor: number;
  intervalDays: number;
  rating: number; // 0 to 5
}

export interface SM2Output {
  repetitions: number;
  easinessFactor: number;
  intervalDays: number;
  nextReviewDate: Date;
}

export function calculateSM2({
  repetitions,
  easinessFactor,
  intervalDays,
  rating,
}: SM2Input): SM2Output {
  // Constrain rating to 0-5
  const q = Math.max(0, Math.min(5, Math.round(rating)));

  let newRepetitions: number;
  let newIntervalDays: number;

  // New easiness factor calculation:
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  let newEF = easinessFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (newEF < 1.3) {
    newEF = 1.3;
  }

  // If rating is 3 or greater, the repetition was successful
  if (q >= 3) {
    if (repetitions === 0) {
      newIntervalDays = 1;
      newRepetitions = 1;
    } else if (repetitions === 1) {
      newIntervalDays = 6;
      newRepetitions = 2;
    } else {
      newIntervalDays = Math.round(intervalDays * newEF);
      newRepetitions = repetitions + 1;
    }
  } else {
    // Failed recall: reset repetitions and schedule for tomorrow (or immediate relearning)
    newRepetitions = 0;
    newIntervalDays = 1;
  }

  const nextReviewDate = new Date();
  nextReviewDate.setDate(nextReviewDate.getDate() + newIntervalDays);

  return {
    repetitions: newRepetitions,
    easinessFactor: Number(newEF.toFixed(2)),
    intervalDays: newIntervalDays,
    nextReviewDate,
  };
}
