/**
 * The onboarding's personalization screens (components/onboarding/
 * wizard.tsx, all asked right after signup and before "moyenne actuelle" —
 * see the brief's reordering) — a tester asked for the onboarding to
 * actually use what the student says is hard for them, not just their
 * grades. Answers are stored as-is in profiles.onboarding_reponses (jsonb
 * — see supabase/migrations/0018_onboarding_reponses.sql) and never feed
 * lib/examen/goal-calc.ts's minutes/day calculation: they only drive the
 * result screen's "Ce que tu as dit"/"Comment Reviix t'aide" boxes
 * (wizard.tsx) — saying otherwise would be dishonest.
 *
 * This list used to be 8 questions (3 "qualification" ones plus 5
 * "personalization" ones added later) with 3 near-duplicate pairs asking
 * the same thing twice in slightly different words — methodeRevision/
 * methodeActuelle ("comment tu révises"), prochainExamen/delaiExamen
 * ("pour quand ton examen"), blocages/difficulteRevision ("ta plus grande
 * difficulté"). One side of each pair was removed (methodeActuelle,
 * delaiExamen, and blocages survive — the better-worded or more
 * informative one of each pair); a profile with a stale value under the
 * removed key (methodeRevision/prochainExamen/difficulteRevision) simply
 * has it ignored by every reader below, never blocking a resume.
 */

export const BLOCAGE_OPTIONS = [
  "pas_de_depart",
  "procrastination",
  "concentration",
  "comprehension",
  "methode",
  "stress",
  "temps",
] as const;
export type BlocageOption = (typeof BLOCAGE_OPTIONS)[number];

export const FREQUENCE_REVISION_OPTIONS = [
  "veille_examen",
  "quelques_jours_avant",
  "regulierement_semaine",
  "revise_presque_pas",
] as const;
export type FrequenceRevisionOption = (typeof FREQUENCE_REVISION_OPTIONS)[number];

export const METHODE_ACTUELLE_OPTIONS = [
  "relit_cours",
  "recopie_ou_fiches_main",
  "videos_ou_applis",
  "ne_sait_pas_trop",
] as const;
export type MethodeActuelleOption = (typeof METHODE_ACTUELLE_OPTIONS)[number];

export const DELAI_EXAMEN_OPTIONS = [
  "moins_une_semaine",
  "une_a_trois_semaines",
  "plus_un_mois",
  "ne_sait_pas_encore",
] as const;
export type DelaiExamenOption = (typeof DELAI_EXAMEN_OPTIONS)[number];

export const LIEU_REVISION_OPTIONS = ["telephone", "ordinateur_tablette", "papier"] as const;
export type LieuRevisionOption = (typeof LIEU_REVISION_OPTIONS)[number];

/** Which of the hardcoded "fiche d'exemple" demo courses the student
 * picked on the trial's first screen (see wizard.tsx's trial steps and
 * lib/onboarding/demo-course.ts) — content is fixed, never AI-generated,
 * so this is just which one to render on every later trial screen. */
export const TRIAL_COURSE_IDS = ["anatomie", "secondeguerre"] as const;
export type TrialCourseId = (typeof TRIAL_COURSE_IDS)[number];

/** The "Découvrir Reviix" trial a non-subscriber goes through right after
 * the result screen (see wizard.tsx) — one screen per value, in this
 * order. Persisted so a student who leaves mid-trial and comes back
 * resumes at the same screen instead of restarting (app/onboarding/
 * page.tsx's resume logic) rather than tracking in-screen progress (e.g.
 * which quiz question) — step-level resume is all the brief asks for. */
export const TRIAL_STEPS = [
  "course",
  "analyzing",
  "fiche",
  "examen",
  "planning",
  "quiz",
  "accroche",
  "creation",
  "paiement",
  "done",
] as const;
export type TrialStep = (typeof TRIAL_STEPS)[number];

/** The exact shape stored in profiles.onboarding_reponses. All optional —
 * each screen's answer is saved independently as it's answered (see
 * wizard.tsx's handleBlocagesContinue/handleFrequenceRevisionChoose/etc.),
 * so a reload mid-flow can tell which one is still missing
 * (app/onboarding/page.tsx's resume bucket). */
export interface OnboardingReponses {
  blocages?: BlocageOption[];
  frequenceRevision?: FrequenceRevisionOption;
  methodeActuelle?: MethodeActuelleOption;
  delaiExamen?: DelaiExamenOption;
  lieuRevision?: LieuRevisionOption;
  /** The trial's own progress — see TrialStep above. Absent for a
   * subscriber (who never enters the trial at all) and for any profile
   * that onboarded before this feature existed. */
  trialStep?: TrialStep;
  trialCourseId?: TrialCourseId;
  /** The fictive exam date picked on the trial's "examen" screen (ISO
   * yyyy-mm-dd) — persisted so resuming at "planning" or later can
   * recompute the same local schedule without re-asking for it. */
  trialExamenDate?: string;
}

export function isValidBlocages(value: unknown): value is BlocageOption[] {
  return Array.isArray(value) && value.length > 0 && value.every((v) => (BLOCAGE_OPTIONS as readonly string[]).includes(v));
}

export function isValidFrequenceRevision(value: unknown): value is FrequenceRevisionOption {
  return typeof value === "string" && (FREQUENCE_REVISION_OPTIONS as readonly string[]).includes(value);
}

export function isValidMethodeActuelle(value: unknown): value is MethodeActuelleOption {
  return typeof value === "string" && (METHODE_ACTUELLE_OPTIONS as readonly string[]).includes(value);
}

export function isValidDelaiExamen(value: unknown): value is DelaiExamenOption {
  return typeof value === "string" && (DELAI_EXAMEN_OPTIONS as readonly string[]).includes(value);
}

export function isValidLieuRevision(value: unknown): value is LieuRevisionOption {
  return typeof value === "string" && (LIEU_REVISION_OPTIONS as readonly string[]).includes(value);
}

export function isValidTrialCourseId(value: unknown): value is TrialCourseId {
  return typeof value === "string" && (TRIAL_COURSE_IDS as readonly string[]).includes(value);
}

export function isValidTrialStep(value: unknown): value is TrialStep {
  return typeof value === "string" && (TRIAL_STEPS as readonly string[]).includes(value);
}

/** yyyy-mm-dd only — mirrors the exam wizard's own date validation
 * (components/examen/goal-wizard.tsx's goToCoefficientStep), but this one
 * never rejects a past date: it's a fictive date for the trial, not a
 * real exam. */
export function isValidTrialExamenDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}
