import { computeStudyPlan, daysUntil, type GoalCalcKind } from "@/lib/examen/goal-calc";

/**
 * The trial's "Découvrir Reviix" flow (see components/onboarding/wizard.tsx's
 * trialExamen step) only ever has ONE hardcoded demo fiche
 * (lib/onboarding/demo-course.ts's DEMO_COURSES — a single fiche, not a
 * chapter of several), so this must always be 1, matching how
 * computeStudyPlan's real callers count real saved fiche rows (see
 * components/examen/goal-wizard.tsx's ficheCountForSelection). It must NOT
 * be the number of sous-points (lettered bullets) inside that one fiche's
 * plan — that inflated the content base 11-14x and let the trial claim
 * hundreds of minutes/day regardless of how far away the chosen exam date
 * was.
 */
export const TRIAL_FICHE_COUNT = 1;

export interface TrialExamenEstimate {
  kind: GoalCalcKind;
  minutesPerDay: number;
}

/**
 * The trial's "Reviix proposerait environ X minutes par jour" estimate,
 * computed the same way as the real "Objectif de note" wizard
 * (computeStudyPlan) but against the trial's single demo fiche. Shared by
 * BOTH the Examen screen and the Planning screen (see
 * components/onboarding/trial-planning-screen.tsx) — calling this same
 * function with the same inputs on both is what guarantees they always
 * show the identical minutesPerDay, never two different numbers for the
 * same trial run.
 *
 * computeStudyPlan itself already clamps minutesPerDay into
 * [MIN_RECOMMENDED_MINUTES_PER_DAY, MAX_RECOMMENDED_MINUTES_PER_DAY] (see
 * goal-calc.ts), so callers never need to re-clamp here — they only
 * branch on `kind`: "excessive-load" means the raw calculation was above
 * the ceiling before clamping, so an honest sentence should be shown
 * instead of the (already-capped) number.
 */
export function computeTrialExamenEstimate(
  currentAverage20: number,
  goal20: number,
  examenDateIso: string,
  revisionJoursSemaine: number,
  today?: Date,
): TrialExamenEstimate {
  const { kind, minutesPerDay } = computeStudyPlan({
    currentAverage20,
    goal20,
    ficheCount: TRIAL_FICHE_COUNT,
    daysUntilExam: daysUntil(examenDateIso, today),
    revisionJoursSemaine,
  });
  return { kind, minutesPerDay };
}
