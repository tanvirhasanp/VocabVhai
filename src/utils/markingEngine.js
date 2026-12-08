import { computeExpiresAt } from './leaderboard';

/**
 * Dynamic Marking & Negative Marking Calculation Engine.
 *
 * Formula:
 *   Final Score = (Correct Answers × Correct Marks)
 *               - (Wrong Answers × Negative Marks)
 *               + (Unanswered Questions × Unanswered Marks)
 *
 * Rules enforced:
 * - Never hardcodes marking values; always uses the provided markingConfig/snapshot.
 * - Never applies negative marking to unanswered questions unless unansweredMarks is explicitly negative.
 * - Never clamps negative final scores or negative percentages to zero.
 * - Performs all intermediate calculations without premature rounding; rounds only final displayed values to 2 decimal places.
 */

export const DEFAULT_MARKING_SCHEMES = [
  {
    id: 'scheme-a',
    name: 'Scheme A',
    description: 'No Negative Marking',
    config: {
      schemeName: 'Scheme A',
      enableNegativeMarking: false,
      allowDecimalMarks: false,
      correctMarks: 1,
      negativeMarks: 0,
      unansweredMarks: 0,
      passMarkPercentage: 50,
    },
  },
  {
    id: 'scheme-b',
    name: 'Scheme B',
    description: 'Quarter Penalty',
    config: {
      schemeName: 'Scheme B',
      enableNegativeMarking: true,
      allowDecimalMarks: true,
      correctMarks: 1,
      negativeMarks: 0.25,
      unansweredMarks: 0,
      passMarkPercentage: 50,
    },
  },
  {
    id: 'scheme-c',
    name: 'Scheme C',
    description: 'Half Penalty',
    config: {
      schemeName: 'Scheme C',
      enableNegativeMarking: true,
      allowDecimalMarks: true,
      correctMarks: 1,
      negativeMarks: 0.5,
      unansweredMarks: 0,
      passMarkPercentage: 60,
    },
  },
  {
    id: 'scheme-d',
    name: 'Scheme D (Custom)',
    description: 'Custom Decimal Marking',
    config: {
      schemeName: 'Scheme D (Custom)',
      enableNegativeMarking: true,
      allowDecimalMarks: true,
      correctMarks: 1.25,
      negativeMarks: 0.75,
      unansweredMarks: 0,
      passMarkPercentage: 50,
    },
  },
];

export const MARKING_PRESETS = DEFAULT_MARKING_SCHEMES;

/**
 * Formats a concise human-readable summary of any marking configuration dynamically.
 */
export function describeMarkingScheme(config = {}) {
  const correct = `+${formatScore(config.correctMarks ?? 1)}`;
  const wrong = config.enableNegativeMarking
    ? `-${formatScore(config.negativeMarks ?? 0)}`
    : '0.00 (Off)';
  const unansVal = Number(config.unansweredMarks ?? 0);
  const unanswered =
    unansVal > 0 ? `+${formatScore(unansVal)}` : formatScore(unansVal);
  return `${correct} / ${wrong} / ${unanswered}`;
}

/**
 * Rounds a number to two decimal places while preserving negative signs
 * and normalizing -0 to 0.
 */
export function roundToTwo(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  const sign = num < 0 ? -1 : 1;
  const rounded = sign * (Math.round((Math.abs(num) + Number.EPSILON) * 100) / 100);
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Formats a numeric value to 2 decimal places for display.
 */
export function formatScore(value) {
  const rounded = roundToTwo(value);
  return rounded.toFixed(2);
}

/**
 * Formats a signed value (e.g., +35.00 or -2.50 or 0.00) for transparent breakdowns.
 */
export function formatSignedScore(value) {
  const rounded = roundToTwo(value);
  if (rounded > 0) return `+${rounded.toFixed(2)}`;
  return rounded.toFixed(2);
}

/**
 * Formats a percentage value accurately, preserving negative percentages.
 */
export function formatPercentage(value) {
  const rounded = roundToTwo(value);
  return `${rounded.toFixed(2)}%`;
}

/**
 * Normalizes a marking configuration object and ensures safe numeric types.
 */
export function normalizeMarkingConfig(config = {}, questionCount = 0) {
  const allowDecimalMarks = Boolean(config.allowDecimalMarks ?? true);
  const enableNegativeMarking = Boolean(config.enableNegativeMarking ?? false);

  const parseNum = (val, fallback) => {
    if (val === '' || val === null || val === undefined) return fallback;
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  };

  let correctMarks = parseNum(config.correctMarks, 1);
  let negativeMarks = parseNum(config.negativeMarks, 0);
  let unansweredMarks = parseNum(config.unansweredMarks, 0);

  if (!allowDecimalMarks) {
    correctMarks = Math.trunc(correctMarks);
    negativeMarks = Math.trunc(negativeMarks);
    unansweredMarks = Math.trunc(unansweredMarks);
  }

  const computedMax = questionCount > 0 ? questionCount * correctMarks : parseNum(config.maximumMarks, 0);
  const hasCustomMax =
    config.maximumMarks !== null &&
    config.maximumMarks !== undefined &&
    config.maximumMarks !== '' &&
    Number.isFinite(Number(config.maximumMarks)) &&
    Number(config.maximumMarks) > 0;

  const maximumMarks = hasCustomMax ? Number(config.maximumMarks) : computedMax;

  const hasPassMark =
    config.passMarkPercentage !== null &&
    config.passMarkPercentage !== undefined &&
    config.passMarkPercentage !== '' &&
    Number.isFinite(Number(config.passMarkPercentage));

  const passMarkPercentage = hasPassMark ? Number(config.passMarkPercentage) : null;

  return {
    enableNegativeMarking,
    allowDecimalMarks,
    correctMarks,
    negativeMarks: Math.abs(negativeMarks),
    unansweredMarks,
    passMarkPercentage,
    maximumMarks,
    autoCalculateMaxMarks: config.autoCalculateMaxMarks ?? !hasCustomMax,
  };
}

/**
 * Validates a marking configuration before saving or publishing an exam.
 * Returns { valid: boolean, errors: Record<string, string> }.
 */
export function validateMarkingConfig(config, questionCount = 0) {
  const errors = {};
  const correctMarks = Number(config.correctMarks);
  const negativeMarks = Number(config.negativeMarks);
  const unansweredMarks = Number(config.unansweredMarks);
  const allowDecimal = Boolean(config.allowDecimalMarks);

  const isWhole = (n) => Number.isInteger(n);

  if (!Number.isFinite(correctMarks) || correctMarks <= 0) {
    errors.correctMarks = 'Correct answer marks must be greater than 0.';
  } else if (!allowDecimal && !isWhole(correctMarks)) {
    errors.correctMarks = 'Decimal marks are disabled; enter a whole number.';
  }

  if (config.enableNegativeMarking) {
    if (!Number.isFinite(negativeMarks) || negativeMarks < 0) {
      errors.negativeMarks = 'Negative mark penalty must be 0 or a positive number (e.g. 0.25).';
    } else if (!allowDecimal && !isWhole(negativeMarks)) {
      errors.negativeMarks = 'Decimal marks are disabled; enter a whole number.';
    }
  }

  if (!Number.isFinite(unansweredMarks)) {
    errors.unansweredMarks = 'Unanswered question marks must be a valid number.';
  } else if (!allowDecimal && !isWhole(unansweredMarks)) {
    errors.unansweredMarks = 'Decimal marks are disabled; enter a whole number.';
  }

  const effectiveMax = config.autoCalculateMaxMarks
    ? questionCount * (Number.isFinite(correctMarks) ? correctMarks : 0)
    : Number(config.maximumMarks);

  if (questionCount > 0 && (!Number.isFinite(effectiveMax) || effectiveMax <= 0)) {
    errors.maximumMarks = 'Maximum examination marks must be greater than 0.';
  }

  if (
    config.passMarkPercentage !== null &&
    config.passMarkPercentage !== undefined &&
    config.passMarkPercentage !== ''
  ) {
    const passPct = Number(config.passMarkPercentage);
    if (!Number.isFinite(passPct) || passPct < 0 || passPct > 100) {
      errors.passMarkPercentage = 'Pass mark percentage must be between 0 and 100.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Creates a deep, immutable snapshot of the marking configuration at exam submission time.
 */
export function createMarkingSnapshot(markingConfig, questionCount = 0) {
  const normalized = normalizeMarkingConfig(markingConfig, questionCount);
  const effectiveMaximum = normalized.autoCalculateMaxMarks
    ? questionCount * normalized.correctMarks
    : normalized.maximumMarks;

  return Object.freeze({
    enableNegativeMarking: normalized.enableNegativeMarking,
    allowDecimalMarks: normalized.allowDecimalMarks,
    correctMarks: normalized.correctMarks,
    negativeMarks: normalized.enableNegativeMarking ? normalized.negativeMarks : 0,
    unansweredMarks: normalized.unansweredMarks,
    passMarkPercentage: normalized.passMarkPercentage,
    maximumMarks: effectiveMaximum,
    capturedAt: new Date().toISOString(),
  });
}

/**
 * Pure core score calculator shared by Exam Evaluation, Admin Simulator, Result Page, Dashboard, and History.
 * Keeps all intermediate calculations unrounded and rounds only final displayed values to 2 decimal places.
 */
export function computeScoreFromCounts({
  correctCount,
  wrongCount,
  unansweredCount,
  markingConfig,
}) {
  const totalQuestions = correctCount + wrongCount + unansweredCount;
  const effectiveConfig = normalizeMarkingConfig(markingConfig, totalQuestions);
  const effectiveNegativePenalty = effectiveConfig.enableNegativeMarking
    ? effectiveConfig.negativeMarks
    : 0;

  // Intermediate values intentionally NOT rounded
  const marksFromCorrectRaw = correctCount * effectiveConfig.correctMarks;
  const marksDeductedWrongRaw = wrongCount * effectiveNegativePenalty;
  const marksFromUnansweredRaw = unansweredCount * effectiveConfig.unansweredMarks;

  // Formula: (Correct * CorrectMarks) - (Wrong * NegativeMarks) + (Unanswered * UnansweredMarks)
  const finalScoreRaw = marksFromCorrectRaw - marksDeductedWrongRaw + marksFromUnansweredRaw;

  const maximumPossibleMarksRaw =
    effectiveConfig.maximumMarks > 0
      ? effectiveConfig.maximumMarks
      : totalQuestions * effectiveConfig.correctMarks;

  // Percentage = (Final Score / Maximum Possible Marks) * 100 (preserves negative percentages)
  const percentageRaw =
    maximumPossibleMarksRaw > 0 ? (finalScoreRaw / maximumPossibleMarksRaw) * 100 : 0;

  const finalScore = roundToTwo(finalScoreRaw);
  const percentage = roundToTwo(percentageRaw);
  const marksFromCorrect = roundToTwo(marksFromCorrectRaw);
  const marksDeductedForWrong = roundToTwo(marksDeductedWrongRaw);
  const marksFromUnanswered = roundToTwo(marksFromUnansweredRaw);
  const maximumPossibleMarks = roundToTwo(maximumPossibleMarksRaw);

  let passStatus = null;
  if (effectiveConfig.passMarkPercentage !== null) {
    // Compare using unrounded percentageRaw so threshold isn't distorted by display rounding,
    // or wait: if percentageRaw is 49.999 vs 50, exact comparison is cleanest.
    passStatus = percentageRaw >= effectiveConfig.passMarkPercentage ? 'PASS' : 'FAIL';
  }

  return {
    totalQuestions,
    correctAnswers: correctCount,
    wrongAnswers: wrongCount,
    unansweredQuestions: unansweredCount,
    marksFromCorrectRaw,
    marksDeductedWrongRaw,
    marksFromUnansweredRaw,
    finalScoreRaw,
    maximumPossibleMarksRaw,
    percentageRaw,
    marksFromCorrect,
    marksDeductedForWrong,
    marksFromUnanswered,
    finalScore,
    maximumPossibleMarks,
    percentage,
    passStatus,
    passMarkPercentage: effectiveConfig.passMarkPercentage,
    effectiveNegativePenalty,
  };
}

/**
 * Evaluates a full exam submission against an exam and user's answers map,
 * freezing an immutable markingSnapshot with the result.
 */
export function evaluateExamAttempt({
  exam,
  answers = {},
  timeSpentSeconds = 0,
  candidateName = 'Anonymous Candidate',
}) {
  const questions = exam.questions || [];
  const markingSnapshot = createMarkingSnapshot(exam.markingConfig, questions.length);

  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  const questionResults = questions.map((question, index) => {
    const selected = answers[question.id];
    const isUnanswered = selected === null || selected === undefined || selected === '';

    let status = 'unanswered';
    let marksAwardedRaw = markingSnapshot.unansweredMarks;

    if (isUnanswered) {
      unansweredCount += 1;
      status = 'unanswered';
      // Explicitly never deduct negativeMarks for unanswered questions
      marksAwardedRaw = markingSnapshot.unansweredMarks;
    } else if (Number(selected) === Number(question.correctIndex)) {
      correctCount += 1;
      status = 'correct';
      marksAwardedRaw = markingSnapshot.correctMarks;
    } else {
      wrongCount += 1;
      status = 'wrong';
      marksAwardedRaw = markingSnapshot.enableNegativeMarking
        ? -markingSnapshot.negativeMarks
        : 0;
    }

    return {
      questionNumber: index + 1,
      questionId: question.id,
      docNo: question.docNo ?? null,
      word: question.word,
      prompt: question.prompt,
      banglaPrompt: question.banglaPrompt || '',
      options: question.options,
      optionMeaningsBn: question.optionMeaningsBn || [],
      correctIndex: question.correctIndex,
      selectedIndex: isUnanswered ? null : Number(selected),
      status,
      marksAwardedRaw,
      marksAwarded: roundToTwo(marksAwardedRaw),
      explanation: question.explanation || '',
      explanationBn: question.explanationBn || '',
    };
  });

  const summary = computeScoreFromCounts({
    correctCount,
    wrongCount,
    unansweredCount,
    markingConfig: markingSnapshot,
  });

  const submittedAt = new Date().toISOString();
  const expiresAt = computeExpiresAt(submittedAt);
  const examCategory = exam.examCategory === 'custom' ? 'custom' : 'fixed';
  const wordRange = exam.selectedWordRange || null;
  const wordRangeLabel =
    exam.wordRangeLabel ||
    (wordRange
      ? `Words #${wordRange.startWord}–#${wordRange.endWord}${wordRange.repeatMode ? ' (Repeat)' : ''}`
      : `${questions.length} Questions`);

  return {
    id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    examId: exam.id,
    baseExamId: exam.baseExamId || exam.id,
    baseExamTitle: exam.baseExamTitle || exam.title,
    examTitle: exam.title,
    examSubtitle: exam.subtitle || '',
    candidateName: String(candidateName || 'Anonymous Candidate').trim() || 'Anonymous Candidate',
    examCategory,
    selectedWordRange: wordRange,
    wordRangeLabel,
    submittedAt,
    expiresAt,
    timeSpentSeconds,
    markingSnapshot,
    ...summary,
    questionResults,
  };
}
