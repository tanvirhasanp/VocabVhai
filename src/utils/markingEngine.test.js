import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MARKING_SCHEMES,
  computeScoreFromCounts,
  describeMarkingScheme,
  evaluateExamAttempt,
  formatPercentage,
  formatScore,
  validateMarkingConfig,
} from './markingEngine';
import {
  ALL_333_QUESTIONS,
  FIXED_10_WORD_SETS,
  INITIAL_EXAMS,
  QUICK_WORD_RANGES,
  generateMergedSetQuestions,
  generateWordRangeQuestions,
  parseBulkVocabLines,
  resolveFixedSetsSelection,
  selectQuestionsFromWordBank,
  validateWordRange,
} from '../data/greVocabData';
import {
  RETENTION_MS,
  buildCategoryLeaderboard,
  computeExpiresAt,
  filterActiveHistory,
  isRecordExpired,
} from './leaderboard';

describe('Dynamic Marking & Negative Marking Engine', () => {
  it('calculates the exact prompt example: 35 correct, 10 wrong, 5 unanswered (+1 / -0.25 / 0) = 32.50', () => {
    const res = computeScoreFromCounts({
      correctCount: 35,
      wrongCount: 10,
      unansweredCount: 5,
      markingConfig: {
        enableNegativeMarking: true,
        allowDecimalMarks: true,
        correctMarks: 1,
        negativeMarks: 0.25,
        unansweredMarks: 0,
        passMarkPercentage: 60,
        maximumMarks: 50,
      },
    });

    expect(res.totalQuestions).toBe(50);
    expect(res.marksFromCorrect).toBe(35);
    expect(res.marksDeductedForWrong).toBe(2.5);
    expect(res.marksFromUnanswered).toBe(0);
    expect(res.finalScore).toBe(32.5);
    expect(res.maximumPossibleMarks).toBe(50);
    expect(res.percentage).toBe(65);
    expect(res.passStatus).toBe('PASS');
    expect(formatScore(res.finalScore)).toBe('32.50');
    expect(formatPercentage(res.percentage)).toBe('65.00%');
  });

  it('preserves negative final score and negative percentage accurately without clamping or flipping sign', () => {
    const res = computeScoreFromCounts({
      correctCount: 2,
      wrongCount: 20,
      unansweredCount: 8,
      markingConfig: {
        enableNegativeMarking: true,
        allowDecimalMarks: true,
        correctMarks: 1,
        negativeMarks: 0.5,
        unansweredMarks: 0,
        passMarkPercentage: 40,
        maximumMarks: 30,
      },
    });

    expect(res.finalScore).toBe(-8);
    expect(res.percentage).toBe(-26.67);
    expect(formatScore(res.finalScore)).toBe('-8.00');
    expect(formatPercentage(res.percentage)).toBe('-26.67%');
    expect(res.passStatus).toBe('FAIL');
  });

  it('never applies negative marking to unanswered questions unless explicitly configured', () => {
    const res = computeScoreFromCounts({
      correctCount: 0,
      wrongCount: 0,
      unansweredCount: 10,
      markingConfig: {
        enableNegativeMarking: true,
        allowDecimalMarks: true,
        correctMarks: 2,
        negativeMarks: 0.75,
        unansweredMarks: 0,
        maximumMarks: 20,
      },
    });

    expect(res.marksDeductedForWrong).toBe(0);
    expect(res.marksFromUnanswered).toBe(0);
    expect(res.finalScore).toBe(0);
    expect(res.percentage).toBe(0);
  });

  it('disables negative marking completely when enableNegativeMarking is false', () => {
    const res = computeScoreFromCounts({
      correctCount: 5,
      wrongCount: 10,
      unansweredCount: 0,
      markingConfig: {
        enableNegativeMarking: false,
        allowDecimalMarks: true,
        correctMarks: 1,
        negativeMarks: 0.5, // Should be ignored when disabled
        unansweredMarks: 0,
        maximumMarks: 15,
      },
    });

    expect(res.effectiveNegativePenalty).toBe(0);
    expect(res.marksDeductedForWrong).toBe(0);
    expect(res.finalScore).toBe(5);
  });

  it('does not round intermediate calculations and only rounds final displayed score to 2 decimal places', () => {
    const res = computeScoreFromCounts({
      correctCount: 3,
      wrongCount: 1,
      unansweredCount: 0,
      markingConfig: {
        enableNegativeMarking: true,
        allowDecimalMarks: true,
        correctMarks: 0.333,
        negativeMarks: 0.111,
        unansweredMarks: 0,
        maximumMarks: 1.332,
      },
    });

    // Unrounded: 3 * 0.333 - 1 * 0.111 = 0.999 - 0.111 = 0.888 -> rounded final = 0.89
    expect(res.marksFromCorrectRaw).toBeCloseTo(0.999, 6);
    expect(res.finalScoreRaw).toBeCloseTo(0.888, 6);
    expect(res.finalScore).toBe(0.89);
  });

  it('stores an immutable marking snapshot so later admin edits do not alter previous results', () => {
    const exam = JSON.parse(JSON.stringify(INITIAL_EXAMS[0]));
    const answers = {};
    exam.questions.forEach((q, idx) => {
      if (idx < 10) answers[q.id] = q.correctIndex; // 10 correct
      else if (idx < 14) answers[q.id] = (q.correctIndex + 1) % 4; // 4 wrong
      // 1 unanswered
    });

    const result = evaluateExamAttempt({ exam, answers, timeSpentSeconds: 120 });
    expect(result.finalScore).toBe(9); // 10*1 - 4*0.25 = 9.00
    expect(result.markingSnapshot.negativeMarks).toBe(0.25);

    // Admin later changes exam marking rules
    exam.markingConfig.correctMarks = 5;
    exam.markingConfig.negativeMarks = 2;

    // Historical result and snapshot must remain completely unchanged
    expect(result.finalScore).toBe(9);
    expect(result.markingSnapshot.correctMarks).toBe(1);
    expect(result.markingSnapshot.negativeMarks).toBe(0.25);
  });

  it('validates decimal marks restriction when allowDecimalMarks is false', () => {
    const invalid = validateMarkingConfig(
      {
        enableNegativeMarking: true,
        allowDecimalMarks: false,
        correctMarks: 1.25,
        negativeMarks: 0.25,
        unansweredMarks: 0,
        maximumMarks: 10,
      },
      8
    );
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.correctMarks).toBeTruthy();
    expect(invalid.errors.negativeMarks).toBeTruthy();
  });

  it('loads all 333 Barron GRE words with bilingual options and explanations', () => {
    expect(ALL_333_QUESTIONS.length).toBe(333);
    expect(INITIAL_EXAMS.length).toBe(6);

    const partCounts = INITIAL_EXAMS.slice(0, 5).map((e) => e.questions.length);
    expect(partCounts).toEqual([50, 50, 75, 75, 83]);
    expect(partCounts.reduce((a, b) => a + b, 0)).toBe(333);
    expect(INITIAL_EXAMS[5].questions.length).toBe(333);

    // Every single one of the 333 questions must have 4 unique options and Bangla meanings
    for (const q of ALL_333_QUESTIONS) {
      expect(q.options.length).toBe(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.optionMeaningsBn.length).toBe(4);
      expect(q.optionMeaningsBn.every(Boolean)).toBe(true);
      expect(q.banglaPrompt).toContain(q.word);
      expect(q.explanationBn).toBeTruthy();
    }

    const parsed = parseBulkVocabLines(
      '39 | Bolster | support; reinforce\n42 | Burgeon | grow forth; send out buds'
    );
    expect(parsed.length).toBe(2);
    expect(parsed[0].word).toBe('Bolster');
    expect(parsed[0].options[parsed[0].correctIndex]).toBe('support; reinforce');
    expect(parsed[0].banglaPrompt).toContain('Bolster');
    expect(parsed[0].explanationBn).toBeTruthy();

    // Verify bilingual fields are carried through evaluateExamAttempt
    const sampleExam = INITIAL_EXAMS[0];
    const evalResult = evaluateExamAttempt({ exam: sampleExam, answers: {} });
    const firstQ = evalResult.questionResults[0];
    expect(firstQ.banglaPrompt).toContain(firstQ.word);
    expect(firstQ.optionMeaningsBn.length).toBe(4);
    expect(firstQ.optionMeaningsBn.every(Boolean)).toBe(true);
    expect(firstQ.explanationBn).toBeTruthy();
    // Verify dynamic scheme summary helper & word bank slicing
    expect(DEFAULT_MARKING_SCHEMES.length).toBeGreaterThanOrEqual(4);
    expect(describeMarkingScheme(DEFAULT_MARKING_SCHEMES[1].config)).toBe(
      '+1.00 / -0.25 / 0.00'
    );
    const sliced = selectQuestionsFromWordBank({
      startNo: 10,
      endNo: 30,
      count: 10,
      shuffle: false,
    });
    expect(sliced.length).toBe(10);
    expect(sliced[0].docNo).toBe(10);
  });

  it('validates and generates custom word range exams strictly from 1..333', () => {
    expect(QUICK_WORD_RANGES.map((r) => [r.start, r.end])).toEqual([
      [1, 14],
      [1, 50],
      [1, 100],
      [1, 150],
      [1, 333],
    ]);

    // Invalid ranges
    expect(validateWordRange('', '50').valid).toBe(false);
    expect(validateWordRange('1.5', '50').valid).toBe(false);
    expect(validateWordRange('0', '50').valid).toBe(false);
    expect(validateWordRange('1', '334').valid).toBe(false);
    expect(validateWordRange('50', '10').valid).toBe(false);

    // Valid custom ranges
    const range15to32 = validateWordRange('15', '32');
    expect(range15to32.valid).toBe(true);
    expect(range15to32.totalWords).toBe(18);

    const q50 = generateWordRangeQuestions({ startWord: 1, endWord: 50 });
    expect(q50.length).toBe(50);
    expect(q50[0].docNo).toBe(1);
    expect(q50[49].docNo).toBe(50);
    expect(new Set(q50.map((q) => q.docNo)).size).toBe(50);
    expect(q50.every((q) => q.docNo >= 1 && q.docNo <= 50)).toBe(true);

    const q15to32 = generateWordRangeQuestions({ startWord: 15, endWord: 32 });
    expect(q15to32.length).toBe(18);
    expect(q15to32[0].word).toBe('Ameliorate');
    expect(q15to32[17].word).toBe('Audacious');

    const q250to333 = generateWordRangeQuestions({ startWord: 250, endWord: 333 });
    expect(q250to333.length).toBe(84);
    expect(q250to333[0].docNo).toBe(250);
    expect(q250to333[83].docNo).toBe(333);

    // Repeat mode generates unique instance IDs
    const qRepeated = generateWordRangeQuestions({
      startWord: 1,
      endWord: 14,
      repeatMode: true,
      repeatRounds: 2,
    });
    expect(qRepeated.length).toBe(28);
    expect(new Set(qRepeated.map((q) => q.id)).size).toBe(28);
  });

  it('enforces 7-day history expiry and builds separate Fixed vs Custom leaderboards', () => {
    const baseMs = new Date('2026-12-01T10:00:00.000Z').getTime();
    const submittedIso = new Date(baseMs).toISOString();
    const expiresIso = computeExpiresAt(submittedIso);
    expect(new Date(expiresIso).getTime() - baseMs).toBe(RETENTION_MS);

    expect(isRecordExpired({ submittedAt: submittedIso, expiresAt: expiresIso }, baseMs + RETENTION_MS - 1000)).toBe(false);
    expect(isRecordExpired({ submittedAt: submittedIso, expiresAt: expiresIso }, baseMs + RETENTION_MS + 1000)).toBe(true);

    const records = [
      {
        id: 'old-expired',
        candidateName: 'Old User',
        examId: 'exam-gre-part-1',
        examTitle: 'Part 1',
        examCategory: 'fixed',
        percentage: 95,
        percentageRaw: 95,
        finalScore: 47.5,
        finalScoreRaw: 47.5,
        timeSpentSeconds: 300,
        submittedAt: submittedIso,
        expiresAt: expiresIso,
      },
      {
        id: 'fixed-a',
        candidateName: 'Alice',
        examId: 'exam-gre-part-1',
        examTitle: 'Part 1',
        examCategory: 'fixed',
        percentage: 80,
        percentageRaw: 80,
        finalScore: 40,
        finalScoreRaw: 40,
        timeSpentSeconds: 420,
        submittedAt: new Date(baseMs + RETENTION_MS - 10000).toISOString(),
        expiresAt: computeExpiresAt(new Date(baseMs + RETENTION_MS - 10000).toISOString()),
      },
      {
        id: 'fixed-b',
        candidateName: 'Bob',
        examId: 'exam-gre-part-1',
        examTitle: 'Part 1',
        examCategory: 'fixed',
        percentage: 80,
        percentageRaw: 80,
        finalScore: 40,
        finalScoreRaw: 40,
        timeSpentSeconds: 300, // Faster than Alice -> ranks #1
        submittedAt: new Date(baseMs + RETENTION_MS - 5000).toISOString(),
        expiresAt: computeExpiresAt(new Date(baseMs + RETENTION_MS - 5000).toISOString()),
      },
      {
        id: 'custom-c',
        candidateName: 'Charlie',
        examId: 'exam-gre-part-1',
        examTitle: 'Custom Range',
        examCategory: 'custom',
        wordRangeLabel: 'Words #15–#32',
        percentage: 90,
        percentageRaw: 90,
        finalScore: 16.2,
        finalScoreRaw: 16.2,
        timeSpentSeconds: 200,
        submittedAt: new Date(baseMs + RETENTION_MS - 5000).toISOString(),
        expiresAt: computeExpiresAt(new Date(baseMs + RETENTION_MS - 5000).toISOString()),
      },
    ];

    const checkNow = baseMs + RETENTION_MS + 1000;
    expect(filterActiveHistory(records, checkNow).map((r) => r.id)).toEqual([
      'fixed-a',
      'fixed-b',
      'custom-c',
    ]);

    const fixedBoard = buildCategoryLeaderboard(records, {
      category: 'fixed',
      nowMs: checkNow,
    });
    expect(fixedBoard.map((r) => [r.rank, r.candidateName])).toEqual([
      [1, 'Bob'],
      [2, 'Alice'],
    ]);

    const customBoard = buildCategoryLeaderboard(records, {
      category: 'custom',
      nowMs: checkNow,
    });
    expect(customBoard.map((r) => [r.rank, r.candidateName, r.wordRangeLabel])).toEqual([
      [1, 'Charlie', 'Words #15–#32'],
    ]);
  });

  it('builds 34 fixed 10-word sets (1-10..331-333) and merges multiple sets cleanly', () => {
    expect(FIXED_10_WORD_SETS.length).toBe(34);
    expect(FIXED_10_WORD_SETS[0].shortLabel).toBe('01–10');
    expect(FIXED_10_WORD_SETS[1].shortLabel).toBe('11–20');
    expect(FIXED_10_WORD_SETS[33].shortLabel).toBe('331–333');
    expect(FIXED_10_WORD_SETS[33].count).toBe(3);

    const totalAcrossSets = FIXED_10_WORD_SETS.reduce((acc, s) => acc + s.count, 0);
    expect(totalAcrossSets).toBe(333);

    // Merging out-of-order set IDs normalizes order cleanly
    const meta = resolveFixedSetsSelection(['set-11-20', 'set-1-10']);
    expect(meta.totalWords).toBe(20);
    expect(meta.rangeSummary).toBe('01–10 + 11–20');
    expect(meta.title).toBe('Set 1, Set 2 (01–10 + 11–20)');
    expect(meta.canonicalId).toBe('fixed-sets:1-10+11-20');

    const merged20 = generateMergedSetQuestions({
      setIds: ['set-11-20', 'set-1-10'],
    });
    expect(merged20.length).toBe(20);
    expect(merged20[0].docNo).toBe(1);
    expect(merged20[19].docNo).toBe(20);

    // Non-contiguous merge: 1-10 + 331-333 = 13 words
    const mergedNonContig = generateMergedSetQuestions({
      setIds: ['set-1-10', 'set-331-333'],
    });
    expect(mergedNonContig.length).toBe(13);
    expect(mergedNonContig.map((q) => q.docNo)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 331, 332, 333,
    ]);
  });
});
