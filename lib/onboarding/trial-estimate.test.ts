import { describe, expect, it } from "vitest";
import { MAX_REASONABLE_HOURS_PER_DAY } from "@/lib/examen/goal-calc";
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
 */

const REASONABLE_MINUTES_PER_DAY_CEILING = MAX_REASONABLE_HOURS_PER_DAY * 60;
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
    expect(result.minutesPerDay).toBeLessThan(REASONABLE_MINUTES_PER_DAY_CEILING);
    // Before the fix this could read ~238 min/day even for a far-away exam
    // date — well under 30 min/day confirms the content base is correctly
    // sized to a single demo fiche, not its sous-points.
    expect(result.minutesPerDay).toBeLessThan(30);
  });

  it("never exceeds MAX_REASONABLE_HOURS_PER_DAY even for a near exam date (tomorrow)", () => {
    const result = computeTrialExamenEstimate(
      DEFAULT_STARTING_AVERAGE,
      DEFAULT_GOAL,
      isoDaysFromToday(1),
      TRIAL_DAYS_PER_WEEK,
      today,
    );

    expect(result.minutesPerDay).toBeLessThan(REASONABLE_MINUTES_PER_DAY_CEILING);
  });

  it("never reaches excessive-load for the most extreme possible grade gap (0 -> 20), far or near", () => {
    const far = computeTrialExamenEstimate(0, 20, isoDaysFromToday(21), TRIAL_DAYS_PER_WEEK, today);
    const near = computeTrialExamenEstimate(0, 20, isoDaysFromToday(1), TRIAL_DAYS_PER_WEEK, today);

    // A single demo fiche's content base (TRIAL_FICHE_COUNT = 1) is small
    // enough that even the maximum possible gap can't push the estimate
    // past MAX_REASONABLE_HOURS_PER_DAY — unlike the old sous-points-based
    // count, which made that easy to hit regardless of the exam date.
    expect(far.kind).not.toBe("excessive-load");
    expect(near.kind).not.toBe("excessive-load");
    expect(far.minutesPerDay).toBeLessThan(REASONABLE_MINUTES_PER_DAY_CEILING);
    expect(near.minutesPerDay).toBeLessThan(REASONABLE_MINUTES_PER_DAY_CEILING);
  });

  it("already-there (goal already met) gives a small maintenance figure, not zero", () => {
    const result = computeTrialExamenEstimate(15, 12, isoDaysFromToday(21), TRIAL_DAYS_PER_WEEK, today);

    expect(result.kind).toBe("already-there");
    expect(result.minutesPerDay).toBeGreaterThan(0);
    expect(result.minutesPerDay).toBeLessThan(REASONABLE_MINUTES_PER_DAY_CEILING);
  });

  it("a farther exam date never asks for more per day than a nearer one, for the same goal", () => {
    const near = computeTrialExamenEstimate(8, 16, isoDaysFromToday(21), TRIAL_DAYS_PER_WEEK, today);
    const far = computeTrialExamenEstimate(8, 16, isoDaysFromToday(90), TRIAL_DAYS_PER_WEEK, today);

    expect(far.minutesPerDay).toBeLessThanOrEqual(near.minutesPerDay);
  });
});
