import { describe, expect, it } from "vitest";
import {
  compareRhythmToNeed,
  computeContentBaseHours,
  computeGapFactor,
  computeGeneralStudyPlan,
  computeStudyPlan,
  clampRecommendedMinutes,
  daysUntil,
  importanceFromCoefficient,
  DEFAULT_FICHE_COUNT_FALLBACK,
  EXCESSIVE_RHYTHM_MULTIPLIER,
  GENERAL_BASE_HOURS_PER_WEEK,
  MAX_RECOMMENDED_MINUTES_PER_DAY,
  MIN_GAP_FACTOR,
  MIN_RECOMMENDED_MINUTES_PER_DAY,
  MINUTES_PER_FICHE_BASE,
  PROGRESSIVE_PLAN_START_MINUTES_PER_DAY,
  PROGRESSIVE_PLAN_THRESHOLD_MINUTES_PER_DAY,
} from "./goal-calc";

describe("computeContentBaseHours", () => {
  it("uses the real fiche count when there is one", () => {
    expect(computeContentBaseHours(4)).toBeCloseTo((4 * MINUTES_PER_FICHE_BASE) / 60, 5);
  });

  it("falls back to a plausible default when the subject has no fiches yet", () => {
    expect(computeContentBaseHours(0)).toBeCloseTo(
      (DEFAULT_FICHE_COUNT_FALLBACK * MINUTES_PER_FICHE_BASE) / 60,
      5,
    );
  });

  it("scales linearly with fiche count", () => {
    expect(computeContentBaseHours(10)).toBeCloseTo(2 * computeContentBaseHours(5), 5);
  });
});

describe("computeGapFactor", () => {
  it("floors at MIN_GAP_FACTOR for a zero or negative gap", () => {
    expect(computeGapFactor(0)).toBe(MIN_GAP_FACTOR);
    expect(computeGapFactor(-3)).toBe(MIN_GAP_FACTOR);
  });

  it("is convex: each extra point costs more than the last", () => {
    const f4 = computeGapFactor(4);
    const f8 = computeGapFactor(8);
    const f12 = computeGapFactor(12);
    // Convexity: the jump from 8->12 must exceed the jump from 4->8.
    expect(f12 - f8).toBeGreaterThan(f8 - f4);
  });

  it("is monotonically increasing with the gap, once past the MIN_GAP_FACTOR floor", () => {
    // Below ~1.1, the raw convex value is still under MIN_GAP_FACTOR, so
    // several small gaps floor to the same number by design (see
    // computeGapFactor's doc comment) — monotonicity is only meaningful
    // once the curve has risen past that floor.
    const gaps = [2, 4, 6, 8, 10, 12];
    for (let i = 1; i < gaps.length; i++) {
      expect(computeGapFactor(gaps[i])).toBeGreaterThan(computeGapFactor(gaps[i - 1]));
    }
  });
});

describe("clampRecommendedMinutes", () => {
  it("never goes below MIN_RECOMMENDED_MINUTES_PER_DAY", () => {
    expect(clampRecommendedMinutes(0)).toBe(MIN_RECOMMENDED_MINUTES_PER_DAY);
    expect(clampRecommendedMinutes(1)).toBe(MIN_RECOMMENDED_MINUTES_PER_DAY);
    expect(clampRecommendedMinutes(14.9)).toBe(MIN_RECOMMENDED_MINUTES_PER_DAY);
    expect(clampRecommendedMinutes(-50)).toBe(MIN_RECOMMENDED_MINUTES_PER_DAY);
  });

  it("never goes above MAX_RECOMMENDED_MINUTES_PER_DAY", () => {
    expect(clampRecommendedMinutes(90.1)).toBe(MAX_RECOMMENDED_MINUTES_PER_DAY);
    expect(clampRecommendedMinutes(238)).toBe(MAX_RECOMMENDED_MINUTES_PER_DAY);
    expect(clampRecommendedMinutes(100_000)).toBe(MAX_RECOMMENDED_MINUTES_PER_DAY);
  });

  it("passes through unchanged inside the range, including the exact boundaries", () => {
    expect(clampRecommendedMinutes(MIN_RECOMMENDED_MINUTES_PER_DAY)).toBe(MIN_RECOMMENDED_MINUTES_PER_DAY);
    expect(clampRecommendedMinutes(MAX_RECOMMENDED_MINUTES_PER_DAY)).toBe(MAX_RECOMMENDED_MINUTES_PER_DAY);
    expect(clampRecommendedMinutes(42)).toBe(42);
  });
});

describe("computeStudyPlan", () => {
  const baseInput = {
    currentAverage20: 10,
    goal20: 14,
    ficheCount: 6,
    daysUntilExam: 35, // 5 weeks
    revisionJoursSemaine: 5,
  };

  /** hoursPerWeek must always be exactly what the (clamped) minutesPerDay
   * implies for daysPerWeek — see goal-calc.ts's finalizeMinutesPerDay —
   * so a screen showing both numbers side by side never contradicts
   * itself, whatever the raw calculation produced. */
  function expectConsistent(result: { minutesPerDay: number; hoursPerWeek: number }, daysPerWeek: number) {
    expect(result.minutesPerDay).toBeGreaterThanOrEqual(MIN_RECOMMENDED_MINUTES_PER_DAY);
    expect(result.minutesPerDay).toBeLessThanOrEqual(MAX_RECOMMENDED_MINUTES_PER_DAY);
    expect(result.hoursPerWeek).toBeCloseTo((result.minutesPerDay * daysPerWeek) / 60, 10);
  }

  it("returns a normal result for a reasonable goal and timeframe", () => {
    const result = computeStudyPlan(baseInput);
    expect(result.kind).toBe("normal");
    expect(result.gap).toBe(4);
    expect(result.totalHours).toBeGreaterThan(0);
    expect(result.suggestedGoal20).toBeUndefined();
    expectConsistent(result, 5);
  });

  it("flags already-there when the goal is at or below the current average, floored to the minimum daily minutes", () => {
    const atLevel = computeStudyPlan({ ...baseInput, goal20: 10 });
    expect(atLevel.kind).toBe("already-there");
    expect(atLevel.gap).toBe(0);
    expect(atLevel.totalHours).toBeGreaterThan(0); // maintenance, not zero
    // The raw maintenance load here (MIN_GAP_FACTOR-scaled) is under 15
    // min/day — the floor is what makes it a believable daily habit
    // instead of an implausible couple of minutes.
    expect(atLevel.minutesPerDay).toBe(MIN_RECOMMENDED_MINUTES_PER_DAY);
    expectConsistent(atLevel, 5);

    const below = computeStudyPlan({ ...baseInput, goal20: 8 });
    expect(below.kind).toBe("already-there");
    expect(below.minutesPerDay).toBe(MIN_RECOMMENDED_MINUTES_PER_DAY);
  });

  it("flags very-ambitious for a goal of 18+ under a normal load, with a lower intermediate milestone", () => {
    const result = computeStudyPlan({
      ...baseInput,
      currentAverage20: 15,
      goal20: 19,
      daysUntilExam: 70, // give it enough runway to not also trip excessive-load
    });
    expect(result.kind).toBe("very-ambitious");
    expect(result.suggestedGoal20).toBeDefined();
    expect(result.suggestedGoal20!).toBeLessThan(19);
    expect(result.suggestedGoal20!).toBeGreaterThan(15);
    expectConsistent(result, 5);
  });

  it("flags excessive-load for a huge gap over a short timeframe, caps the displayed minutes at the ceiling, and proposes a lower, achievable goal", () => {
    // A 15-point gap over the baseline's full 5 weeks is only "progressive"
    // under the current calibration (see the "flags progressive" test
    // below) — compressing the same gap into 2 weeks is what pushes it
    // past the excessive-load ceiling.
    const result = computeStudyPlan({ ...baseInput, currentAverage20: 2, goal20: 19, daysUntilExam: 14 });
    expect(result.kind).toBe("excessive-load");
    // The raw calculation is well past the ceiling — clamped down to
    // exactly MAX_RECOMMENDED_MINUTES_PER_DAY rather than shown as-is.
    expect(result.minutesPerDay).toBe(MAX_RECOMMENDED_MINUTES_PER_DAY);
    expect(result.suggestedGoal20).toBeDefined();
    expect(result.suggestedGoal20!).toBeLessThan(19);
    expect(result.suggestedGoal20!).toBeGreaterThanOrEqual(2);
    expectConsistent(result, 5);
  });

  it("flags progressive for a demanding-but-not-extreme gap, with a starting point and an easier milestone", () => {
    const result = computeStudyPlan({ ...baseInput, currentAverage20: 4, goal20: 19, daysUntilExam: 21 });
    expect(result.kind).toBe("progressive");
    expect(result.minutesPerDay).toBeGreaterThan(PROGRESSIVE_PLAN_THRESHOLD_MINUTES_PER_DAY);
    expect(result.minutesPerDay).toBeLessThanOrEqual(MAX_RECOMMENDED_MINUTES_PER_DAY);
    expect(result.startMinutesPerDay).toBe(PROGRESSIVE_PLAN_START_MINUTES_PER_DAY);
    expect(result.suggestedGoal20).toBeDefined();
    expect(result.suggestedGoal20!).toBeLessThan(19);
    expect(result.suggestedGoal20!).toBeGreaterThan(4);
    expectConsistent(result, 5);
  });

  it("flags excessive-load for an exam that's too close, given a real gap to close, capped at the ceiling", () => {
    // Same mechanism as a huge gap: compressing the same total hours into
    // MIN_WEEKS_BEFORE_EXAM's single week drives hours/day over the
    // threshold on its own — no separate "too close" branch needed. A
    // genuinely tight timeline (1 day) with a real gap (8 points) is what
    // should trip it; a trivial gap over the same single day legitimately
    // might not (a couple of focused hours is plausible), so this isn't
    // testing "any gap", just a realistic one.
    const result = computeStudyPlan({
      ...baseInput,
      currentAverage20: 9,
      goal20: 17,
      daysUntilExam: 1,
    });
    expect(result.kind).toBe("excessive-load");
    expect(result.minutesPerDay).toBe(MAX_RECOMMENDED_MINUTES_PER_DAY);
    expectConsistent(result, 5);
  });

  it("never divides by fewer than MIN_WEEKS_BEFORE_EXAM weeks, even for a same-day exam", () => {
    const today = computeStudyPlan({ ...baseInput, daysUntilExam: 0 });
    const oneWeekOut = computeStudyPlan({ ...baseInput, daysUntilExam: 7 });
    expect(today.hoursPerWeek).toBeCloseTo(oneWeekOut.hoursPerWeek, 5);
  });

  it("falls back to the default days/week when revisionJoursSemaine is not positive, still within the recommended range", () => {
    const result = computeStudyPlan({ ...baseInput, revisionJoursSemaine: 0 });
    expectConsistent(result, 5); // DEFAULT_REVISION_JOURS_SEMAINE
  });

  it("never returns minutesPerDay outside [MIN_RECOMMENDED_MINUTES_PER_DAY, MAX_RECOMMENDED_MINUTES_PER_DAY], across a wide sweep of inputs including extreme/edge values", () => {
    const grades = [0, 2, 5, 9.5, 10, 14, 18, 20];
    const ficheCounts = [0, 1, 3, 6, 14, 40];
    const dayCounts = [0, 1, 7, 14, 21, 35, 90, 365];
    const daysPerWeekOptions = [1, 2, 4, 5, 7];

    for (const currentAverage20 of grades) {
      for (const goal20 of grades) {
        for (const ficheCount of ficheCounts) {
          for (const daysUntilExam of dayCounts) {
            for (const revisionJoursSemaine of daysPerWeekOptions) {
              const result = computeStudyPlan({
                currentAverage20,
                goal20,
                ficheCount,
                daysUntilExam,
                revisionJoursSemaine,
              });
              expect(result.minutesPerDay).toBeGreaterThanOrEqual(MIN_RECOMMENDED_MINUTES_PER_DAY);
              expect(result.minutesPerDay).toBeLessThanOrEqual(MAX_RECOMMENDED_MINUTES_PER_DAY);
              expect(result.hoursPerWeek).toBeCloseTo(
                (result.minutesPerDay * revisionJoursSemaine) / 60,
                10,
              );
              if (result.startMinutesPerDay !== undefined) {
                expect(result.startMinutesPerDay).toBeGreaterThanOrEqual(MIN_RECOMMENDED_MINUTES_PER_DAY);
                expect(result.startMinutesPerDay).toBeLessThanOrEqual(MAX_RECOMMENDED_MINUTES_PER_DAY);
              }
            }
          }
        }
      }
    }
  });
});

describe("importanceFromCoefficient", () => {
  it("maps low coefficients to normale, half-points included", () => {
    expect(importanceFromCoefficient(0.5)).toBe("normale");
    expect(importanceFromCoefficient(1)).toBe("normale");
  });

  it("maps a coefficient of 1.5 and up (not just exactly 2) to importante", () => {
    expect(importanceFromCoefficient(1.5)).toBe("importante");
    expect(importanceFromCoefficient(2)).toBe("importante");
    expect(importanceFromCoefficient(2.5)).toBe("importante");
  });

  it("maps 3 and above to tres_importante", () => {
    expect(importanceFromCoefficient(3)).toBe("tres_importante");
    expect(importanceFromCoefficient(7)).toBe("tres_importante");
  });
});

describe("computeGeneralStudyPlan", () => {
  const baseInput = {
    currentAverage20: 10,
    goal20: 13,
    classeCycle: "lycee" as const,
    revisionJoursSemaine: 5,
  };

  function expectConsistent(result: { minutesPerDay: number; hoursPerWeek: number }, daysPerWeek: number) {
    expect(result.minutesPerDay).toBeGreaterThanOrEqual(MIN_RECOMMENDED_MINUTES_PER_DAY);
    expect(result.minutesPerDay).toBeLessThanOrEqual(MAX_RECOMMENDED_MINUTES_PER_DAY);
    expect(result.hoursPerWeek).toBeCloseTo((result.minutesPerDay * daysPerWeek) / 60, 10);
  }

  it("returns a normal result scaled by the school-level base, with no totalHours/weeks dimension", () => {
    const result = computeGeneralStudyPlan(baseInput);
    expect(result.kind).toBe("normal");
    expect(result.gap).toBe(3);
    expect((result as { totalHours?: number }).totalHours).toBeUndefined();
    expectConsistent(result, 5);
  });

  it("scales the base hours by school level — a higher level implies more weekly hours for the same gap", () => {
    const college = computeGeneralStudyPlan({ ...baseInput, classeCycle: "college" });
    const superieur = computeGeneralStudyPlan({ ...baseInput, classeCycle: "superieur" });
    expect(superieur.hoursPerWeek).toBeGreaterThan(college.hoursPerWeek);
    expect(GENERAL_BASE_HOURS_PER_WEEK.superieur).toBeGreaterThan(GENERAL_BASE_HOURS_PER_WEEK.college);
    expectConsistent(college, 5);
    expectConsistent(superieur, 5);
  });

  it("flags already-there when the goal is at or below the current average, floored to the minimum daily minutes", () => {
    const result = computeGeneralStudyPlan({ ...baseInput, goal20: 10 });
    expect(result.kind).toBe("already-there");
    expect(result.gap).toBe(0);
    expect(result.minutesPerDay).toBe(MIN_RECOMMENDED_MINUTES_PER_DAY);
    expectConsistent(result, 5);
  });

  it("flags very-ambitious for a goal of 18+, with a lower intermediate milestone", () => {
    const result = computeGeneralStudyPlan({ ...baseInput, currentAverage20: 15, goal20: 19 });
    expect(result.kind).toBe("very-ambitious");
    expect(result.suggestedGoal20).toBeDefined();
    expect(result.suggestedGoal20!).toBeLessThan(19);
    expect(result.suggestedGoal20!).toBeGreaterThan(15);
    expectConsistent(result, 5);
  });

  it("flags excessive-load for a huge gap, caps the displayed minutes at the ceiling, and proposes a lower, achievable goal", () => {
    const result = computeGeneralStudyPlan({ ...baseInput, currentAverage20: 3, goal20: 19 });
    expect(result.kind).toBe("excessive-load");
    expect(result.minutesPerDay).toBe(MAX_RECOMMENDED_MINUTES_PER_DAY);
    expect(result.suggestedGoal20).toBeDefined();
    expect(result.suggestedGoal20!).toBeLessThan(19);
    expectConsistent(result, 5);
  });

  it("flags progressive for a demanding-but-not-extreme gap, with a starting point and an easier milestone", () => {
    const result = computeGeneralStudyPlan({ ...baseInput, currentAverage20: 8, goal20: 18 });
    expect(result.kind).toBe("progressive");
    expect(result.minutesPerDay).toBeGreaterThan(PROGRESSIVE_PLAN_THRESHOLD_MINUTES_PER_DAY);
    expect(result.minutesPerDay).toBeLessThanOrEqual(MAX_RECOMMENDED_MINUTES_PER_DAY);
    expect(result.startMinutesPerDay).toBe(PROGRESSIVE_PLAN_START_MINUTES_PER_DAY);
    expect(result.suggestedGoal20).toBeDefined();
    expect(result.suggestedGoal20!).toBeLessThan(18);
    expect(result.suggestedGoal20!).toBeGreaterThan(8);
    expectConsistent(result, 5);
  });

  it("falls back to the default days/week when revisionJoursSemaine is not positive, still within the recommended range", () => {
    const result = computeGeneralStudyPlan({ ...baseInput, revisionJoursSemaine: 0 });
    expectConsistent(result, 5); // DEFAULT_REVISION_JOURS_SEMAINE
  });

  it("never returns minutesPerDay outside [MIN_RECOMMENDED_MINUTES_PER_DAY, MAX_RECOMMENDED_MINUTES_PER_DAY], across a wide sweep of inputs including extreme/edge values", () => {
    const grades = [0, 2, 5, 9.5, 10, 14, 18, 20];
    const classeCycles = ["college", "lycee", "superieur"] as const;
    const daysPerWeekOptions = [1, 2, 4, 5, 7];

    for (const currentAverage20 of grades) {
      for (const goal20 of grades) {
        for (const classeCycle of classeCycles) {
          for (const revisionJoursSemaine of daysPerWeekOptions) {
            const result = computeGeneralStudyPlan({
              currentAverage20,
              goal20,
              classeCycle,
              revisionJoursSemaine,
            });
            expect(result.minutesPerDay).toBeGreaterThanOrEqual(MIN_RECOMMENDED_MINUTES_PER_DAY);
            expect(result.minutesPerDay).toBeLessThanOrEqual(MAX_RECOMMENDED_MINUTES_PER_DAY);
            expect(result.hoursPerWeek).toBeCloseTo((result.minutesPerDay * revisionJoursSemaine) / 60, 10);
          }
        }
      }
    }
  });
});

describe("daysUntil", () => {
  it("computes whole calendar days between two ISO dates", () => {
    const today = new Date(Date.UTC(2026, 10, 7)); // 2026-11-07
    expect(daysUntil("2026-12-12", today)).toBe(35);
    expect(daysUntil("2026-11-07", today)).toBe(0);
    expect(daysUntil("2026-11-01", today)).toBe(-6);
  });
});

describe("compareRhythmToNeed", () => {
  it("flags insufficient when the chosen rhythm falls short, with the real gap", () => {
    const result = compareRhythmToNeed(4, 3);
    expect(result.kind).toBe("insufficient");
    expect(result.gapHoursPerWeek).toBeCloseTo(1, 5);
  });

  it("flags sufficient when the chosen rhythm meets or modestly exceeds what's needed", () => {
    expect(compareRhythmToNeed(4, 4).kind).toBe("sufficient");
    expect(compareRhythmToNeed(4, 6).kind).toBe("sufficient"); // 1.5x, under the 1.8x threshold
  });

  it("flags excessive once the chosen rhythm is well beyond what's needed", () => {
    const result = compareRhythmToNeed(4, 8); // 2x
    expect(result.kind).toBe("excessive");
    expect(result.gapHoursPerWeek).toBe(0);
  });

  it("treats the excessive threshold itself as still sufficient, not excessive", () => {
    expect(compareRhythmToNeed(4, 4 * EXCESSIVE_RHYTHM_MULTIPLIER).kind).toBe("sufficient");
  });
});
