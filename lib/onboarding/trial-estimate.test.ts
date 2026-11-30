import { describe, expect, it } from "vitest";
import { MAX_RECOMMENDED_MINUTES_PER_DAY, MIN_RECOMMENDED_MINUTES_PER_DAY } from "@/lib/examen/goal-calc";
import { computeTrialExamenEstimate, TRIAL_FICHE_COUNT } from "./trial-estimate";

/**
 * Regression coverage for a bug where the trial's "Reviix proposerait
 * environ X minutes par jour" estimate (components/onboarding/wizard.tsx's
 * trialExamen step) used the number of sous-points inside the demo fiche's
 * plan (11 for the anatomie course, 14 for secondeguerre) as `ficheCount`,
 * instead of 1 — the trial only ever has one demo fiche. That inflated the
 * content base 11-14x, which could read as several hundred minutes/day
 * however far away the chosen exam date was. TRIAL_FICHE_COUNT fixes this
 * at the module level, so these tests exercise computeTrialExamenEstimate
 * exactly as the wizard now calls it.
 *
 * Also covers the sitewide MIN_RECOMMENDED_MINUTES_PER_DAY/
 * MAX_RECOMMENDED_MINUTES_PER_DAY floor/ceiling (goal-calc.ts) as it
 * applies to the trial specifically, and the guarantee that the Examen
 * and Planning trial screens always show the identical number (both call
 * this same function with the same inputs — see
 * components/onboarding/trial-estimate-line.tsx's doc comment).
 */

const DEFAULT_STARTING_AVERAGE = 10;
const DEFAULT_GOAL = 12; // DEFAULT_STARTING_AVERAGE + DEFAULT_GOAL_OFFSET
const TRIAL_DAYS_PER_WEEK = 5; // ASSUMED_DAYS_PER_WEEK in wizard.tsx

const today = new Date("2026-11-30T00:00:00.000Z");

function isoDaysFromToday(days: number): string {
  const d = new Date(today);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

describe("TRIAL_FICHE_COUNT", () => {
  it("is exactly 1 — the trial only ever has one demo fiche", () => {
    expect(TRIAL_FICHE_COUNT).toBe(1);
  });
});

describe("computeTrialExamenEstimate", () => {
  it.each([
    ["3 weeks away", 21],
    ["6 weeks away", 42],
    ["3 months away", 90],
  ])("stays a believable everyday number for a far exam date (%s) with the default averages", (_label, days) => {
    const result = computeTrialExamenEstimate(
      DEFAULT_STARTING_AVERAGE,
      DEFAULT_GOAL,
      isoDaysFromToday(days),
      TRIAL_DAYS_PER_WEEK,
      today,
    );

    expect(result.kind).toBe("normal");
    // Before the fix this could read ~238 min/day even for a far-away exam
    // date. The single demo fiche's content base is so small that the raw
    // calculation actually falls under the sitewide floor here, landing
    // exactly on MIN_RECOMMENDED_MINUTES_PER_DAY rather than some
    // implausible "2 minutes a day".
    expect(result.minutesPerDay).toBe(MIN_RECOMMENDED_MINUTES_PER_DAY);
  });

  it("never exceeds MAX_RECOMMENDED_MINUTES_PER_DAY even for a near exam date (tomorrow)", () => {
    const result = computeTrialExamenEstimate(
      DEFAULT_STARTING_AVERAGE,
      DEFAULT_GOAL,
      isoDaysFromToday(1),
      TRIAL_DAYS_PER_WEEK,
      today,
    );

    expect(result.minutesPerDay).toBeLessThanOrEqual(MAX_RECOMMENDED_MINUTES_PER_DAY);
    expect(result.minutesPerDay).toBeGreaterThanOrEqual(MIN_RECOMMENDED_MINUTES_PER_DAY);
  });

  it("never reaches excessive-load for the most extreme possible grade gap (0 -> 20), far or near", () => {
    const far = computeTrialExamenEstimate(0, 20, isoDaysFromToday(21), TRIAL_DAYS_PER_WEEK, today);
    const near = computeTrialExamenEstimate(0, 20, isoDaysFromToday(1), TRIAL_DAYS_PER_WEEK, today);

    // A single demo fiche's content base (TRIAL_FICHE_COUNT = 1) is small
    // enough that even the maximum possible gap can't push the raw
    // calculation past MAX_RECOMMENDED_MINUTES_PER_DAY — unlike the old
    // sous-points-based count, which made that easy to hit regardless of
    // the exam date.
    expect(far.kind).not.toBe("excessive-load");
    expect(near.kind).not.toBe("excessive-load");
    expect(far.minutesPerDay).toBeLessThanOrEqual(MAX_RECOMMENDED_MINUTES_PER_DAY);
    expect(near.minutesPerDay).toBeLessThanOrEqual(MAX_RECOMMENDED_MINUTES_PER_DAY);
  });

  it("already-there (goal already met) is floored to the minimum daily minutes, not an implausible couple of minutes", () => {
    const result = computeTrialExamenEstimate(15, 12, isoDaysFromToday(21), TRIAL_DAYS_PER_WEEK, today);

    expect(result.kind).toBe("already-there");
    expect(result.minutesPerDay).toBe(MIN_RECOMMENDED_MINUTES_PER_DAY);
  });

  it("a farther exam date never asks for more per day than a nearer one, for the same goal", () => {
    const near = computeTrialExamenEstimate(8, 16, isoDaysFromToday(21), TRIAL_DAYS_PER_WEEK, today);
    const far = computeTrialExamenEstimate(8, 16, isoDaysFromToday(90), TRIAL_DAYS_PER_WEEK, today);

    expect(far.minutesPerDay).toBeLessThanOrEqual(near.minutesPerDay);
  });

  it("never returns minutesPerDay outside [MIN_RECOMMENDED_MINUTES_PER_DAY, MAX_RECOMMENDED_MINUTES_PER_DAY], across a sweep of grades and dates", () => {
    const grades = [0, 5, 10, 15, 20];
    const dayCounts = [1, 7, 14, 21, 42, 90, 365];

    for (const currentAverage20 of grades) {
      for (const goal20 of grades) {
        for (const days of dayCounts) {
          const result = computeTrialExamenEstimate(
            currentAverage20,
            goal20,
            isoDaysFromToday(days),
            TRIAL_DAYS_PER_WEEK,
            today,
          );
          expect(result.minutesPerDay).toBeGreaterThanOrEqual(MIN_RECOMMENDED_MINUTES_PER_DAY);
          expect(result.minutesPerDay).toBeLessThanOrEqual(MAX_RECOMMENDED_MINUTES_PER_DAY);
        }
      }
    }
  });

  it("gives the Examen and Planning trial screens the identical estimate for the identical inputs", () => {
    // Both screens call this exact function with the exact same
    // arguments (see components/onboarding/wizard.tsx's trialExamen step
    // and trial-planning-screen.tsx) — calling it twice with the same
    // inputs here is what that guarantee reduces to: same in, same out.
    const inputs = [DEFAULT_STARTING_AVERAGE, DEFAULT_GOAL, isoDaysFromToday(21), TRIAL_DAYS_PER_WEEK, today] as const;
    const examenScreenEstimate = computeTrialExamenEstimate(...inputs);
    const planningScreenEstimate = computeTrialExamenEstimate(...inputs);

    expect(planningScreenEstimate).toEqual(examenScreenEstimate);
  });
});
