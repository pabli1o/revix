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
 * The trial Examen screen's "Reviix proposerait environ X minutes par
 * jour" estimate, computed the same way as the real "Objectif de note"
 * wizard (computeStudyPlan) but against the trial's single demo fiche.
 * Callers branch on `kind`: "excessive-load" means computeStudyPlan itself
 * already flagged minutesPerDay as unreasonable (past
 * MAX_REASONABLE_HOURS_PER_DAY), so an honest sentence should be shown
 * instead of the raw number.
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
