/**
 * The 3 qualification screens added after "quelle moyenne veux-tu
 * atteindre ?" and before the analyzing animation (components/onboarding/
 * wizard.tsx) — a tester asked for the onboarding to actually use what the
 * student says is hard for them, not just their grades. Answers are
 * stored as-is in profiles.onboarding_reponses (jsonb — see supabase/
 * migrations/0018_onboarding_reponses.sql) and never feed
 * lib/examen/goal-calc.ts's minutes/day calculation: they only drive the
 * result screen's "Ce que tu as dit, et comment Reviix t'aide" box
 * (REVIIX_HELP_BY_BLOCAGE below) — saying otherwise would be dishonest.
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

export const METHODE_REVISION_OPTIONS = ["relit", "recopie", "fiches_maison", "revise_peu"] as const;
export type MethodeRevisionOption = (typeof METHODE_REVISION_OPTIONS)[number];

export const PROCHAIN_EXAMEN_OPTIONS = ["cette_semaine", "ce_mois", "dans_2_3_mois", "pas_de_date"] as const;
export type ProchainExamenOption = (typeof PROCHAIN_EXAMEN_OPTIONS)[number];

/**
 * The 5 extra personalization screens added right after signup (see
 * wizard.tsx, between "prénom" and "moyenne actuelle") — distinct from the
 * 3 qualification screens above, which stay exactly as they were. Answers
 * are stored the same way: as-is in profiles.onboarding_reponses, never
 * fed into lib/examen/goal-calc.ts's minutes/day calculation — they only
 * drive the result screen's "Ce que tu as dit" box (see wizard.tsx).
 */
export const FREQUENCE_REVISION_OPTIONS = [
  "veille_examen",
  "quelques_jours_avant",
  "regulierement_semaine",
  "revise_presque_pas",
] as const;
export type FrequenceRevisionOption = (typeof FREQUENCE_REVISION_OPTIONS)[number];

export const DIFFICULTE_REVISION_OPTIONS = [
  "ne_sait_pas_par_ou_commencer",
  "manque_de_motivation",
  "oublie_vite",
  "manque_de_temps",
] as const;
export type DifficulteRevisionOption = (typeof DIFFICULTE_REVISION_OPTIONS)[number];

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
  "paiement",
  "done",
] as const;
export type TrialStep = (typeof TRIAL_STEPS)[number];

/** The exact shape stored in profiles.onboarding_reponses. All optional —
 * each screen's answer is saved independently as it's answered (see
 * wizard.tsx's handleBlocagesContinue/handleMethodeRevisionContinue/
 * handleProchainExamenContinue), so a reload mid-flow can tell which of
 * the 3 is still missing (app/onboarding/page.tsx's resume bucket). */
export interface OnboardingReponses {
  blocages?: BlocageOption[];
  methodeRevision?: MethodeRevisionOption;
  prochainExamen?: ProchainExamenOption;
  frequenceRevision?: FrequenceRevisionOption;
  difficulteRevision?: DifficulteRevisionOption;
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

export function isValidMethodeRevision(value: unknown): value is MethodeRevisionOption {
  return typeof value === "string" && (METHODE_REVISION_OPTIONS as readonly string[]).includes(value);
}

export function isValidProchainExamen(value: unknown): value is ProchainExamenOption {
  return typeof value === "string" && (PROCHAIN_EXAMEN_OPTIONS as readonly string[]).includes(value);
}

export function isValidFrequenceRevision(value: unknown): value is FrequenceRevisionOption {
  return typeof value === "string" && (FREQUENCE_REVISION_OPTIONS as readonly string[]).includes(value);
}

export function isValidDifficulteRevision(value: unknown): value is DifficulteRevisionOption {
  return typeof value === "string" && (DIFFICULTE_REVISION_OPTIONS as readonly string[]).includes(value);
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
