"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChoiceCard } from "@/components/ui/choice-card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useCountUp } from "@/components/ui/use-count-up";
import { AnalyzingScreen } from "@/components/ui/analyzing-screen";
import { Confetti } from "@/components/ui/confetti";
import { Card } from "@/components/ui/card";
import { GradeSlider } from "@/components/examen/grade-slider";
import { CalendarPicker } from "@/components/planning/calendar-picker";
import { consumeResumeFicheCreation } from "@/components/fiches/new/resume-flag";
import { clearDraftSources } from "@/components/fiches/new/local-draft";
import { saveLocalOnboarding, loadLocalOnboarding, clearLocalOnboarding } from "./local-onboarding";
import { TrialNextButton, TRIAL_CONTENT_BOTTOM_PADDING } from "./trial-next-button";
import { TrialFicheScreen } from "./trial-fiche-screen";
import { TrialPlanningScreen } from "./trial-planning-screen";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useLocale } from "@/components/i18n/locale-provider";
import { resolveGradeScale, formatGrade } from "@/lib/i18n/grade-scale";
import type { ClasseCycle } from "@/lib/supabase/database.types";
import {
  computeGeneralStudyPlan,
  computeStudyPlan,
  daysUntil,
  clampGrade,
  roundToGradeStep,
  type GeneralGoalCalcResult,
} from "@/lib/examen/goal-calc";
import { PricingCards } from "@/components/abonnement/pricing-cards";
import { DEMO_COURSES } from "@/lib/onboarding/demo-course";
import {
  BLOCAGE_OPTIONS,
  METHODE_REVISION_OPTIONS,
  PROCHAIN_EXAMEN_OPTIONS,
  FREQUENCE_REVISION_OPTIONS,
  DIFFICULTE_REVISION_OPTIONS,
  METHODE_ACTUELLE_OPTIONS,
  DELAI_EXAMEN_OPTIONS,
  LIEU_REVISION_OPTIONS,
  TRIAL_COURSE_IDS,
  type BlocageOption,
  type MethodeRevisionOption,
  type ProchainExamenOption,
  type FrequenceRevisionOption,
  type DifficulteRevisionOption,
  type MethodeActuelleOption,
  type DelaiExamenOption,
  type LieuRevisionOption,
  type TrialCourseId,
  type TrialStep,
} from "@/lib/onboarding/qualification";

const CYCLE_VALUES: ClasseCycle[] = ["college", "lycee", "superieur"];

/** A bit above the starting average, so the goal slider never starts at
 * "no improvement" by default — same idea as the exam wizard's own
 * DEFAULT_GOAL_OFFSET (components/examen/goal-wizard.tsx), duplicated
 * rather than shared since the two flows have no other state in common. */
const DEFAULT_GOAL_OFFSET = 2;
const DEFAULT_STARTING_AVERAGE = 10;

/** Onboarding no longer asks "combien de jours par semaine" — the general
 * estimate (computeGeneralStudyPlan) still needs a days/week to turn
 * hours/week into minutes/day, so this assumes a believable middle-ground
 * rhythm instead. Also what gets saved as the default revision_jours_
 * semaine at the end of onboarding (see handleFinish) — editable
 * afterward in "Modifier mon temps de révision" like any other rhythm. */
const ASSUMED_DAYS_PER_WEEK = 5;

/** Same list components/planning/settings-panel.tsx offers in "Modifier
 * mon temps de révision" — kept in sync manually (no shared module for
 * one 7-value array) since this is the only other place it needs to
 * exist: rounding the onboarding result's minutes/day onto a value the
 * student could actually pick there (see roundToNearestMinutesOption,
 * used by handleFinish). */
const MINUTES_OPTIONS = [15, 20, 30, 45, 60, 75, 90];

function roundToNearestMinutesOption(minutes: number): number {
  return MINUTES_OPTIONS.reduce((closest, option) =>
    Math.abs(option - minutes) < Math.abs(closest - minutes) ? option : closest,
  );
}

/** Exactly 15s, per the brief — AnalyzingScreen's `totalDurationMs`
 * scales its default ~7.2s timing proportionally to hit this exactly. */
const TRIAL_ANALYZING_DURATION_MS = 15_000;

export type Step =
  | "classe"
  | "niveau"
  | "prenom"
  | "frequenceRevision"
  | "difficulteRevision"
  | "methodeActuelle"
  | "delaiExamen"
  | "lieuRevision"
  | "moyenneActuelle"
  | "moyenneObjectif"
  | "blocages"
  | "methodeRevision"
  | "prochainExamen"
  | "analyzing"
  | "result"
  | "trialCourse"
  | "trialAnalyzing"
  | "trialFiche"
  | "trialExamen"
  | "trialPlanning"
  | "trialQuiz"
  | "trialPaiement";
const STEP_ORDER: Step[] = [
  "classe",
  "niveau",
  "prenom",
  "frequenceRevision",
  "difficulteRevision",
  "methodeActuelle",
  "delaiExamen",
  "lieuRevision",
  "moyenneActuelle",
  "moyenneObjectif",
  "blocages",
  "methodeRevision",
  "prochainExamen",
];

/** What the server already knows about an authenticated-but-incomplete
 * profile, so the wizard can resume exactly where the account left off
 * (see app/onboarding/page.tsx) instead of re-asking classe/niveau/prénom
 * (now saved right after the prénom step, before signup — see
 * handlePrenomContinue) or the moyennes/qualification answers saved along
 * the way. Never set for mode="anonymous".*/
export interface OnboardingPrefill {
  prenom?: string | null;
  classeCycle?: ClasseCycle | null;
  classeNiveau?: string | null;
  moyenneGeneraleDepart?: number | null;
  objectifMoyenne?: number | null;
  blocages?: BlocageOption[] | null;
  methodeRevision?: MethodeRevisionOption | null;
  prochainExamen?: ProchainExamenOption | null;
  frequenceRevision?: FrequenceRevisionOption | null;
  difficulteRevision?: DifficulteRevisionOption | null;
  methodeActuelle?: MethodeActuelleOption | null;
  delaiExamen?: DelaiExamenOption | null;
  lieuRevision?: LieuRevisionOption | null;
  trialCourseId?: TrialCourseId | null;
  trialExamenDate?: string | null;
}

export function OnboardingWizard({
  mode,
  initialStep,
  prefill,
  isSubscribed = false,
}: {
  mode: "anonymous" | "authenticated";
  /** Authenticated resume only — which of the 3 checkpoints the profile
   * has already reached (see app/onboarding/page.tsx's bucket logic). */
  initialStep?: Step;
  prefill?: OnboardingPrefill;
  /** Whether this account already has an active subscription — decides
   * what the result screen's final button does (see handleFinish): a
   * subscriber goes straight to /fiches/new as before, a non-subscriber
   * instead continues into the "Découvrir Reviix" trial (the free real
   * generation it used to lead to is gone — see lib/subscription/gate.ts).
   * Always false for mode="anonymous" (no account yet to be subscribed). */
  isSubscribed?: boolean;
}) {
  const router = useRouter();
  const { t, locale } = useLocale();
  const scale = resolveGradeScale(locale, null);
  const [step, setStep] = useState<Step>(initialStep ?? "classe");

  const [prenom, setPrenom] = useState(prefill?.prenom ?? "");
  const [cycle, setCycle] = useState<ClasseCycle | null>(prefill?.classeCycle ?? null);
  const [niveau, setNiveau] = useState(
    prefill?.classeCycle && prefill.classeCycle !== "superieur" ? (prefill.classeNiveau ?? "") : "",
  );
  const [superieurText, setSuperieurText] = useState(
    prefill?.classeCycle === "superieur" ? (prefill.classeNiveau ?? "") : "",
  );

  const [moyenneActuelle, setMoyenneActuelle] = useState(prefill?.moyenneGeneraleDepart ?? DEFAULT_STARTING_AVERAGE);
  const [moyenneObjectif, setMoyenneObjectif] = useState(
    prefill?.objectifMoyenne ?? DEFAULT_STARTING_AVERAGE + DEFAULT_GOAL_OFFSET,
  );
  const [blocages, setBlocages] = useState<BlocageOption[]>(prefill?.blocages ?? []);
  const [methodeRevision, setMethodeRevision] = useState<MethodeRevisionOption | null>(
    prefill?.methodeRevision ?? null,
  );
  const [prochainExamen, setProchainExamen] = useState<ProchainExamenOption | null>(
    prefill?.prochainExamen ?? null,
  );
  const [calcResult, setCalcResult] = useState<GeneralGoalCalcResult | null>(null);
  const [analysisRun, setAnalysisRun] = useState(0);

  // The 5 extra personalization screens (see lib/onboarding/qualification.ts) —
  // asked right after signup, before "moyenne actuelle".
  const [frequenceRevision, setFrequenceRevision] = useState<FrequenceRevisionOption | null>(
    prefill?.frequenceRevision ?? null,
  );
  const [difficulteRevision, setDifficulteRevision] = useState<DifficulteRevisionOption | null>(
    prefill?.difficulteRevision ?? null,
  );
  const [methodeActuelle, setMethodeActuelle] = useState<MethodeActuelleOption | null>(
    prefill?.methodeActuelle ?? null,
  );
  const [delaiExamen, setDelaiExamen] = useState<DelaiExamenOption | null>(prefill?.delaiExamen ?? null);
  const [lieuRevision, setLieuRevision] = useState<LieuRevisionOption | null>(prefill?.lieuRevision ?? null);

  // The "Découvrir Reviix" trial (non-subscribers only — see handleFinish).
  const [trialCourseId, setTrialCourseId] = useState<TrialCourseId | null>(prefill?.trialCourseId ?? null);
  const [trialAnalysisRun, setTrialAnalysisRun] = useState(0);
  const [trialExamenDate, setTrialExamenDate] = useState<string | null>(prefill?.trialExamenDate ?? null);
  const [trialQuizIndex, setTrialQuizIndex] = useState(0);
  const [trialQuizSelected, setTrialQuizSelected] = useState<number | null>(null);
  const [trialQuizConfirmed, setTrialQuizConfirmed] = useState<[boolean, boolean]>([false, false]);
  const [trialQuizAnswers, setTrialQuizAnswers] = useState<[number | null, number | null]>([null, null]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Anonymous only — two cases, never both:
  //  - "nouveau=1" (every landing-page call to action — see
  //    components/marketing/landing-page.tsx / landing-header.tsx): a
  //    forced fresh start. Wipe anything left over from a previous
  //    attempt so this never silently resumes past the first question,
  //    then clean the param off the address bar.
  //  - otherwise, a visitor who already answered classe/niveau/prénom
  //    (saved locally right before being sent to sign up — see
  //    handlePrenomContinue) came back here mid-flow (browser back from
  //    /signup, a reload) — skip straight back to signup instead of
  //    re-asking.
  useEffect(() => {
    if (mode !== "anonymous") return;

    const params = new URLSearchParams(window.location.search);
    if (params.get("nouveau") === "1") {
      clearLocalOnboarding();
      consumeResumeFicheCreation();
      void clearDraftSources().catch(() => {});
      params.delete("nouveau");
      const qs = params.toString();
      window.history.replaceState(null, "", qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
      return;
    }

    if (loadLocalOnboarding()) {
      router.replace("/signup");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function chooseCycle(value: ClasseCycle) {
    setCycle(value);
    setNiveau("");
    setSuperieurText("");
    setStep("niveau");
  }

  function chooseNiveau(value: string) {
    setNiveau(value);
    setStep("prenom");
  }

  /** The step that used to be "keep going locally" is now "create your
   * account" — signup happens right after prénom, not at the very end
   * (see the result-step redesign below). Anonymous: stash the trio
   * locally (nothing to attach it to yet) and send the visitor to sign
   * up; authenticated (an account already exists — e.g. resuming from
   * bucket 1, see app/onboarding/page.tsx): save it directly and keep
   * going in this same wizard. */
  async function handlePrenomContinue() {
    if (!cycle) return;
    const finalNiveau = cycle === "superieur" ? superieurText.trim() : niveau;
    setError(null);

    if (mode === "anonymous") {
      saveLocalOnboarding({ prenom: prenom.trim(), classeCycle: cycle, classeNiveau: finalNiveau });
      router.push("/signup");
      return;
    }

    setSubmitting(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prenom: prenom.trim(), classeCycle: cycle, classeNiveau: finalNiveau }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      return;
    }
    setStep("frequenceRevision");
  }

  /** Authenticated-only from here on (anonymous mode never reaches past
   * prénom — see handlePrenomContinue above) — each remaining screen
   * saves straight to the profile as it's answered, "au fil des écrans",
   * rather than waiting for the final "Terminer". The 5 handlers below
   * (frequenceRevision → lieuRevision) are the new personalization
   * screens, inserted right after signup and before "moyenne actuelle". */
  async function handleFrequenceRevisionChoose(value: FrequenceRevisionOption) {
    setFrequenceRevision(value);
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ frequenceRevision: value }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      return;
    }
    setStep("difficulteRevision");
  }

  async function handleDifficulteRevisionChoose(value: DifficulteRevisionOption) {
    setDifficulteRevision(value);
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ difficulteRevision: value }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      return;
    }
    setStep("methodeActuelle");
  }

  async function handleMethodeActuelleChoose(value: MethodeActuelleOption) {
    setMethodeActuelle(value);
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ methodeActuelle: value }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      return;
    }
    setStep("delaiExamen");
  }

  async function handleDelaiExamenChoose(value: DelaiExamenOption) {
    setDelaiExamen(value);
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delaiExamen: value }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      return;
    }
    setStep("lieuRevision");
  }

  async function handleLieuRevisionChoose(value: LieuRevisionOption) {
    setLieuRevision(value);
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lieuRevision: value }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      return;
    }
    setStep("moyenneActuelle");
  }

  async function handleMoyenneActuelleContinue() {
    setMoyenneObjectif(roundToGradeStep(clampGrade(moyenneActuelle + DEFAULT_GOAL_OFFSET)));
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ moyenneGeneraleDepart: moyenneActuelle }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      return;
    }
    setStep("moyenneObjectif");
  }

  async function handleObjectifValidate() {
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ objectifMoyenne: moyenneObjectif }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      return;
    }
    // computeGeneralStudyPlan now runs after the 3 qualification screens
    // below (see handleProchainExamenChoose) — this screen just saves the
    // goal and moves on.
    setStep("blocages");
  }

  function toggleBlocage(value: BlocageOption) {
    setBlocages((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));
  }

  async function handleBlocagesContinue() {
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blocages }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      return;
    }
    setStep("methodeRevision");
  }

  async function handleMethodeRevisionChoose(value: MethodeRevisionOption) {
    setMethodeRevision(value);
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ methodeRevision: value }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      return;
    }
    setStep("prochainExamen");
  }

  /** The last qualification screen — only now does the actual plan get
   * computed (previously done right after "objectif", see
   * handleObjectifValidate above), since every answer that could inform
   * the result screen is in by this point. */
  async function handleProchainExamenChoose(value: ProchainExamenOption) {
    if (!cycle) return;
    setProchainExamen(value);
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prochainExamen: value }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      return;
    }

    const result = computeGeneralStudyPlan({
      currentAverage20: moyenneActuelle,
      goal20: moyenneObjectif,
      classeCycle: cycle,
      // Onboarding no longer asks for a rhythm — see ASSUMED_DAYS_PER_WEEK.
      revisionJoursSemaine: ASSUMED_DAYS_PER_WEEK,
    });
    setCalcResult(result);
    setAnalysisRun((n) => n + 1);
    setStep("analyzing");
  }

  /** Mirrors goal-wizard.tsx's adoptSuggestedGoal — lets the student accept
   * the easier milestone offered for "very-ambitious"/"progressive"
   * results without leaving the result screen. Persists the corrected
   * objectif too (fire-and-forget: the final "Terminer" below resends it
   * regardless, so a failure here just means a reload before clicking
   * Terminer would show the pre-milestone objectif again — not worth
   * blocking the UI over). */
  function adoptSuggestedObjectif(suggested: number) {
    if (!cycle) return;
    setMoyenneObjectif(suggested);
    const result = computeGeneralStudyPlan({
      currentAverage20: moyenneActuelle,
      goal20: suggested,
      classeCycle: cycle,
      revisionJoursSemaine: ASSUMED_DAYS_PER_WEEK,
    });
    setCalcResult(result);
    fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ objectifMoyenne: suggested }),
    }).catch(() => {});
  }

  async function handleFinish() {
    if (!calcResult) return;
    setSubmitting(true);
    setError(null);
    const finalNiveau = cycle === "superieur" ? superieurText.trim() : niveau;

    // No rhythm was ever asked in this flow — seed one from the result
    // itself so "Tu as prévu X" keeps working everywhere else (exam
    // creation, planning) instead of comparing against nothing. For
    // "progressive", that's the eased-in starting point (what the result
    // screen actually told the student to begin doing), not the full
    // target load. /api/onboarding only applies this if the profile's
    // rhythm is still untouched — it never overwrites a real choice.
    const defaultMinutesPerDay =
      calcResult.kind === "progressive" ? calcResult.startMinutesPerDay ?? 20 : calcResult.minutesPerDay;

    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prenom,
        classeCycle: cycle,
        classeNiveau: finalNiveau,
        revisionJoursSemaine: ASSUMED_DAYS_PER_WEEK,
        revisionMinutesJour: roundToNearestMinutesOption(defaultMinutesPerDay),
        moyenneGeneraleDepart: moyenneActuelle,
        objectifMoyenne: moyenneObjectif,
        blocages,
        methodeRevision,
        prochainExamen,
        complete: true,
        // A non-subscriber never gets the free real generation this used
        // to lead to (see lib/subscription/gate.ts) — instead they try
        // the real screens on a fiche written in advance (see the
        // "trial*" steps below). Recorded so a reload mid-trial resumes
        // at the same screen (app/onboarding/page.tsx) instead of this
        // "Terminer" POST's own onboarding_completed=true sending them
        // straight to /fiches.
        ...(isSubscribed ? {} : { trialStep: "course" as const }),
      }),
    });

    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      setSubmitting(false);
      return;
    }

    if (!isSubscribed) {
      setSubmitting(false);
      setStep("trialCourse");
      return;
    }

    // Resumes the anonymous "Nouvelle fiche" draft (see creation-flow.tsx)
    // if this account came from the public creation screen — otherwise
    // the normal post-onboarding destination is fiche creation itself
    // (signup now happens right after prénom, so onboarding always
    // finishes authenticated — see handlePrenomContinue).
    const resume = consumeResumeFicheCreation();
    router.replace(resume ? "/fiches/new?resume=1" : "/fiches/new");
    router.refresh();
  }

  /** Called once per demo-trial step reached (see the "trial*" steps
   * below) to persist resume progress — fire-and-forget, same spirit as
   * adoptSuggestedObjectif above: losing one of these writes in a
   * network blip just means a reload lands one trial screen earlier than
   * where the student actually was, never a broken state. */
  function saveTrialProgress(patch: { trialStep?: TrialStep; trialCourseId?: TrialCourseId; trialExamenDate?: string }) {
    fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).catch(() => {});
  }

  const selectedTrialCourse = trialCourseId ? DEMO_COURSES[trialCourseId] : null;

  function handleTrialCourseNext() {
    if (!trialCourseId) return;
    saveTrialProgress({ trialStep: "analyzing", trialCourseId });
    setTrialAnalysisRun((n) => n + 1);
    setStep("trialAnalyzing");
  }

  function handleTrialFicheNext() {
    saveTrialProgress({ trialStep: "examen" });
    setStep("trialExamen");
  }

  function handleTrialExamenNext() {
    if (!trialExamenDate) return;
    saveTrialProgress({ trialStep: "planning", trialExamenDate });
    setStep("trialPlanning");
  }

  function handleTrialPlanningNext() {
    saveTrialProgress({ trialStep: "quiz" });
    setStep("trialQuiz");
  }

  function handleTrialQuizNext() {
    saveTrialProgress({ trialStep: "paiement" });
    setStep("trialPaiement");
  }

  function chooseTrialQuizAnswer(choiceIndex: number) {
    setTrialQuizSelected(choiceIndex);
  }

  function confirmTrialQuizAnswer() {
    if (trialQuizSelected === null) return;
    setTrialQuizConfirmed((prev) => {
      const next = [...prev] as [boolean, boolean];
      next[trialQuizIndex] = true;
      return next;
    });
    setTrialQuizAnswers((prev) => {
      const next = [...prev] as [number | null, number | null];
      next[trialQuizIndex] = trialQuizSelected;
      return next;
    });
    if (trialQuizIndex === 0) {
      setTrialQuizIndex(1);
      setTrialQuizSelected(null);
    }
  }

  function handleContinueWithoutSubscription() {
    saveTrialProgress({ trialStep: "done" });
    router.push("/fiches");
  }

  const canGoPrenom = cycle !== "superieur" || superieurText.trim().length > 0;
  const canFinish = prenom.trim().length > 0;

  const animatedHoursPerWeek = useCountUp(calcResult?.hoursPerWeek ?? 0);
  const animatedMinutesPerDay = useCountUp(calcResult?.minutesPerDay ?? 0);

  const formStepIndex = STEP_ORDER.indexOf(step);
  const showProgressBar = formStepIndex >= 0;

  return (
    <div className="notebook-paper flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-bg-card p-8 shadow-xl">
        <div className="mb-4 flex justify-end">
          <LanguageSwitcher />
        </div>
        {showProgressBar && <ProgressBar step={formStepIndex + 1} total={STEP_ORDER.length} />}

        {step === "classe" && (
          <div>
            <h1 className="font-heading text-2xl font-semibold">{t.onboarding.classe.title}</h1>
            <p className="mt-1 text-sm text-text-muted">{t.onboarding.classe.subtitle}</p>

            <div className="mt-6 flex flex-col gap-3">
              {CYCLE_VALUES.map((value) => (
                <ChoiceCard
                  key={value}
                  title={t.onboarding.classe.options[value].label}
                  description={t.onboarding.classe.options[value].description}
                  onClick={() => chooseCycle(value)}
                />
              ))}
            </div>
          </div>
        )}

        {step === "niveau" && (
          <div>
            <button
              type="button"
              onClick={() => setStep("classe")}
              className="mb-4 rounded-full border border-border bg-black/[0.03] px-4 py-1.5 text-sm text-text-muted transition-colors hover:border-accent hover:text-accent"
            >
              ← {t.common.back}
            </button>
            <h1 className="font-heading text-2xl font-semibold">{t.onboarding.niveau.title}</h1>

            {cycle === "superieur" ? (
              <div className="mt-6">
                <Input
                  autoFocus
                  placeholder={t.onboarding.niveau.superieurPlaceholder}
                  value={superieurText}
                  onChange={(e) => setSuperieurText(e.target.value)}
                />
                <Button
                  className="mt-6 w-full"
                  disabled={!canGoPrenom}
                  onClick={() => setStep("prenom")}
                >
                  {t.onboarding.niveau.continuer}
                </Button>
              </div>
            ) : (
              <div className="mt-6 flex flex-col gap-3">
                {(cycle === "college" ? t.onboarding.niveau.collegeNiveaux : t.onboarding.niveau.lyceeNiveaux).map(
                  (value) => (
                    <ChoiceCard key={value} title={value} onClick={() => chooseNiveau(value)} />
                  ),
                )}
              </div>
            )}
          </div>
        )}

        {step === "prenom" && (
          <div>
            <button
              type="button"
              onClick={() => setStep("niveau")}
              className="mb-4 rounded-full border border-border bg-black/[0.03] px-4 py-1.5 text-sm text-text-muted transition-colors hover:border-accent hover:text-accent"
            >
              ← {t.common.back}
            </button>
            <h1 className="font-heading text-2xl font-semibold">{t.onboarding.prenom.title}</h1>
            <p className="mt-2 text-sm text-text-muted">{t.onboarding.prenom.subtitle}</p>
            <Input
              autoFocus
              className="mt-6"
              placeholder={t.onboarding.prenom.placeholder}
              value={prenom}
              onChange={(e) => setPrenom(e.target.value)}
            />
            <Button className="mt-6 w-full" disabled={!canFinish || submitting} onClick={handlePrenomContinue}>
              {t.onboarding.prenom.continuer}
            </Button>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
          </div>
        )}

        {step === "frequenceRevision" && (
          <div>
            <button
              type="button"
              onClick={() => setStep("prenom")}
              className="mb-4 rounded-full border border-border bg-black/[0.03] px-4 py-1.5 text-sm text-text-muted transition-colors hover:border-accent hover:text-accent"
            >
              ← {t.common.back}
            </button>
            <h1 className="font-heading text-2xl font-semibold">{t.onboarding.frequenceRevision.title}</h1>
            <div className="mt-6 flex flex-col gap-3">
              {FREQUENCE_REVISION_OPTIONS.map((value) => (
                <ChoiceCard
                  key={value}
                  title={t.onboarding.frequenceRevision.options[value]}
                  selected={frequenceRevision === value}
                  disabled={submitting}
                  onClick={() => handleFrequenceRevisionChoose(value)}
                />
              ))}
            </div>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
          </div>
        )}

        {step === "difficulteRevision" && (
          <div>
            <button
              type="button"
              onClick={() => setStep("frequenceRevision")}
              className="mb-4 rounded-full border border-border bg-black/[0.03] px-4 py-1.5 text-sm text-text-muted transition-colors hover:border-accent hover:text-accent"
            >
              ← {t.common.back}
            </button>
            <h1 className="font-heading text-2xl font-semibold">{t.onboarding.difficulteRevision.title}</h1>
            <div className="mt-6 flex flex-col gap-3">
              {DIFFICULTE_REVISION_OPTIONS.map((value) => (
                <ChoiceCard
                  key={value}
                  title={t.onboarding.difficulteRevision.options[value]}
                  selected={difficulteRevision === value}
                  disabled={submitting}
                  onClick={() => handleDifficulteRevisionChoose(value)}
                />
              ))}
            </div>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
          </div>
        )}

        {step === "methodeActuelle" && (
          <div>
            <button
              type="button"
              onClick={() => setStep("difficulteRevision")}
              className="mb-4 rounded-full border border-border bg-black/[0.03] px-4 py-1.5 text-sm text-text-muted transition-colors hover:border-accent hover:text-accent"
            >
              ← {t.common.back}
            </button>
            <h1 className="font-heading text-2xl font-semibold">{t.onboarding.methodeActuelle.title}</h1>
            <div className="mt-6 flex flex-col gap-3">
              {METHODE_ACTUELLE_OPTIONS.map((value) => (
                <ChoiceCard
                  key={value}
                  title={t.onboarding.methodeActuelle.options[value]}
                  selected={methodeActuelle === value}
                  disabled={submitting}
                  onClick={() => handleMethodeActuelleChoose(value)}
                />
              ))}
            </div>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
          </div>
        )}

        {step === "delaiExamen" && (
          <div>
            <button
              type="button"
              onClick={() => setStep("methodeActuelle")}
              className="mb-4 rounded-full border border-border bg-black/[0.03] px-4 py-1.5 text-sm text-text-muted transition-colors hover:border-accent hover:text-accent"
            >
              ← {t.common.back}
            </button>
            <h1 className="font-heading text-2xl font-semibold">{t.onboarding.delaiExamen.title}</h1>
            <div className="mt-6 flex flex-col gap-3">
              {DELAI_EXAMEN_OPTIONS.map((value) => (
                <ChoiceCard
                  key={value}
                  title={t.onboarding.delaiExamen.options[value]}
                  selected={delaiExamen === value}
                  disabled={submitting}
                  onClick={() => handleDelaiExamenChoose(value)}
                />
              ))}
            </div>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
          </div>
        )}

        {step === "lieuRevision" && (
          <div>
            <button
              type="button"
              onClick={() => setStep("delaiExamen")}
              className="mb-4 rounded-full border border-border bg-black/[0.03] px-4 py-1.5 text-sm text-text-muted transition-colors hover:border-accent hover:text-accent"
            >
              ← {t.common.back}
            </button>
            <h1 className="font-heading text-2xl font-semibold">{t.onboarding.lieuRevision.title}</h1>
            <div className="mt-6 flex flex-col gap-3">
              {LIEU_REVISION_OPTIONS.map((value) => (
                <ChoiceCard
                  key={value}
                  title={t.onboarding.lieuRevision.options[value]}
                  selected={lieuRevision === value}
                  disabled={submitting}
                  onClick={() => handleLieuRevisionChoose(value)}
                />
              ))}
            </div>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
          </div>
        )}

        {step === "moyenneActuelle" && (
          <div>
            <button
              type="button"
              onClick={() => setStep("lieuRevision")}
              className="mb-4 rounded-full border border-border bg-black/[0.03] px-4 py-1.5 text-sm text-text-muted transition-colors hover:border-accent hover:text-accent"
            >
              ← {t.common.back}
            </button>
            <h1 className="font-heading text-2xl font-semibold">{t.onboarding.moyenne.actuelle.title}</h1>
            <p className="mt-1 text-sm text-text-muted">{t.onboarding.moyenne.actuelle.subtitle}</p>
            <div className="mt-8">
              <GradeSlider
                value={moyenneActuelle}
                onChange={setMoyenneActuelle}
                scale={scale}
                locale={locale}
                ariaLabel={t.onboarding.moyenne.actuelle.title}
              />
            </div>
            <Button className="mt-8 w-full" disabled={submitting} onClick={handleMoyenneActuelleContinue}>
              {t.onboarding.moyenne.actuelle.continuer}
            </Button>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
          </div>
        )}

        {step === "moyenneObjectif" && (
          <div>
            <button
              type="button"
              onClick={() => setStep("moyenneActuelle")}
              className="mb-4 rounded-full border border-border bg-black/[0.03] px-4 py-1.5 text-sm text-text-muted transition-colors hover:border-accent hover:text-accent"
            >
              ← {t.common.back}
            </button>
            <h1 className="font-heading text-2xl font-semibold">{t.onboarding.moyenne.objectif.title}</h1>
            <p className="mt-1 text-sm text-text-muted">{t.onboarding.moyenne.objectif.subtitle}</p>
            <div className="mt-8">
              <GradeSlider
                value={moyenneObjectif}
                onChange={setMoyenneObjectif}
                scale={scale}
                locale={locale}
                ariaLabel={t.onboarding.moyenne.objectif.title}
              />
            </div>
            <Button className="mt-8 w-full" disabled={submitting} onClick={handleObjectifValidate}>
              {t.onboarding.moyenne.objectif.valider}
            </Button>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
          </div>
        )}

        {step === "blocages" && (
          <div>
            <button
              type="button"
              onClick={() => setStep("moyenneObjectif")}
              className="mb-4 rounded-full border border-border bg-black/[0.03] px-4 py-1.5 text-sm text-text-muted transition-colors hover:border-accent hover:text-accent"
            >
              ← {t.common.back}
            </button>
            <h1 className="font-heading text-2xl font-semibold">{t.onboarding.blocages.title}</h1>
            <p className="mt-1 text-sm text-text-muted">{t.onboarding.blocages.subtitle}</p>
            <div className="mt-6 flex flex-col gap-3">
              {BLOCAGE_OPTIONS.map((value) => (
                <ChoiceCard
                  key={value}
                  title={t.onboarding.blocages.options[value]}
                  selected={blocages.includes(value)}
                  onClick={() => toggleBlocage(value)}
                />
              ))}
            </div>
            <Button
              className="mt-6 w-full"
              disabled={blocages.length === 0 || submitting}
              onClick={handleBlocagesContinue}
            >
              {t.onboarding.blocages.continuer}
            </Button>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
          </div>
        )}

        {step === "methodeRevision" && (
          <div>
            <button
              type="button"
              onClick={() => setStep("blocages")}
              className="mb-4 rounded-full border border-border bg-black/[0.03] px-4 py-1.5 text-sm text-text-muted transition-colors hover:border-accent hover:text-accent"
            >
              ← {t.common.back}
            </button>
            <h1 className="font-heading text-2xl font-semibold">{t.onboarding.methodeRevision.title}</h1>
            <div className="mt-6 flex flex-col gap-3">
              {METHODE_REVISION_OPTIONS.map((value) => (
                <ChoiceCard
                  key={value}
                  title={t.onboarding.methodeRevision.options[value]}
                  selected={methodeRevision === value}
                  disabled={submitting}
                  onClick={() => handleMethodeRevisionChoose(value)}
                />
              ))}
            </div>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
          </div>
        )}

        {step === "prochainExamen" && (
          <div>
            <button
              type="button"
              onClick={() => setStep("methodeRevision")}
              className="mb-4 rounded-full border border-border bg-black/[0.03] px-4 py-1.5 text-sm text-text-muted transition-colors hover:border-accent hover:text-accent"
            >
              ← {t.common.back}
            </button>
            <h1 className="font-heading text-2xl font-semibold">{t.onboarding.prochainExamen.title}</h1>
            <div className="mt-6 flex flex-col gap-3">
              {PROCHAIN_EXAMEN_OPTIONS.map((value) => (
                <ChoiceCard
                  key={value}
                  title={t.onboarding.prochainExamen.options[value]}
                  selected={prochainExamen === value}
                  disabled={submitting}
                  onClick={() => handleProchainExamenChoose(value)}
                />
              ))}
            </div>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
          </div>
        )}

        {step === "analyzing" && (
          <AnalyzingScreen
            key={analysisRun}
            spinnerLabel={t.onboarding.moyenne.analyzing.title}
            items={[
              t.onboarding.moyenne.analyzing.step1,
              t.onboarding.moyenne.analyzing.step2,
              t.onboarding.moyenne.analyzing.step3,
            ]}
            onDone={() => setStep("result")}
          />
        )}

        {step === "result" && calcResult && (
          <div>
            <Confetti key={`confetti-${analysisRun}`} />
            <div className="rounded-2xl border border-border bg-bg-elevated p-6">
              {calcResult.kind === "already-there" && (
                <p className="text-center font-heading text-xl font-semibold text-text">
                  {t.examen.wizard.result.alreadyThere(t.examen.wizard.result.hours(Math.round(animatedHoursPerWeek * 2) / 2))}
                </p>
              )}

              {calcResult.kind === "normal" && (
                <div className="text-center">
                  <p className="font-heading text-lg font-semibold text-text">
                    {t.onboarding.moyenne.result.headline(
                      formatGrade(moyenneActuelle, scale, locale),
                      formatGrade(moyenneObjectif, scale, locale),
                    )}
                  </p>
                  {/* Minutes/day is the big, motivating number; hours/week
                     is the smaller supporting figure underneath — the
                     reverse of the previous single-sentence layout, so the
                     everyday-sized number is what catches the eye. */}
                  <p className="mt-2 font-heading text-5xl font-bold text-accent">
                    {t.examen.wizard.result.minutes(Math.round(animatedMinutesPerDay))}
                  </p>
                  <p className="text-sm text-text-muted">{t.examen.wizard.result.perDayLabel}</p>
                  <p className="mt-1 text-sm text-text-muted">
                    {t.examen.wizard.result.perWeekLine(t.examen.wizard.result.hours(Math.round(animatedHoursPerWeek * 2) / 2))}
                  </p>
                  <p className="mt-3 text-sm font-medium text-accent">
                    {t.examen.wizard.result.encouragement(Math.round(animatedMinutesPerDay))}
                  </p>
                </div>
              )}

              {calcResult.kind === "progressive" && (
                <div className="text-center">
                  <p className="font-heading text-lg font-semibold text-text">
                    {t.examen.wizard.result.progressiveIntro(formatGrade(moyenneObjectif, scale, locale))}
                  </p>
                  <p className="mt-2 font-heading text-5xl font-bold text-accent">
                    {t.examen.wizard.result.minutes(calcResult.startMinutesPerDay ?? 0)}
                  </p>
                  <p className="mt-2 text-sm font-medium text-accent">
                    {t.examen.wizard.result.progressiveStart(t.examen.wizard.result.minutes(calcResult.startMinutesPerDay ?? 0))}
                  </p>
                  <p className="mt-2 text-sm text-text-muted">
                    {t.examen.wizard.result.progressiveFullLoad(
                      t.examen.wizard.result.hours(Math.round(animatedHoursPerWeek * 2) / 2),
                    )}
                  </p>
                  {calcResult.suggestedGoal20 !== undefined && (
                    <p className="mt-1 text-sm text-text-muted">
                      {t.examen.wizard.result.progressiveMilestone(formatGrade(calcResult.suggestedGoal20, scale, locale))}
                    </p>
                  )}
                </div>
              )}

              {calcResult.kind === "very-ambitious" && (
                <p className="text-center font-heading text-xl font-semibold text-text">
                  {t.examen.wizard.result.veryAmbitious(
                    formatGrade(moyenneObjectif, scale, locale),
                    t.examen.wizard.result.hours(Math.round(animatedHoursPerWeek * 2) / 2),
                    formatGrade(calcResult.suggestedGoal20!, scale, locale),
                  )}
                </p>
              )}

              {calcResult.kind === "excessive-load" && (
                <p className="text-center font-heading text-xl font-semibold text-text">
                  {t.examen.wizard.result.excessiveLoad(
                    formatGrade(moyenneObjectif, scale, locale),
                    t.examen.wizard.result.minutes(Math.round(animatedMinutesPerDay)),
                    formatGrade(calcResult.suggestedGoal20!, scale, locale),
                  )}
                </p>
              )}

              {(frequenceRevision || difficulteRevision || methodeActuelle || delaiExamen || lieuRevision) && (
                <div className="mt-4 rounded-xl bg-bg-card p-4 text-left">
                  <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                    {t.onboarding.moyenne.result.ceQueTuAsDit.title}
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {frequenceRevision && (
                      <li className="text-sm text-text">
                        {t.onboarding.moyenne.result.ceQueTuAsDit.frequenceRevision[frequenceRevision]}
                      </li>
                    )}
                    {difficulteRevision && (
                      <li className="text-sm text-text">
                        {t.onboarding.moyenne.result.ceQueTuAsDit.difficulteRevision[difficulteRevision]}
                      </li>
                    )}
                    {methodeActuelle && (
                      <li className="text-sm text-text">
                        {t.onboarding.moyenne.result.ceQueTuAsDit.methodeActuelle[methodeActuelle]}
                      </li>
                    )}
                    {delaiExamen && (
                      <li className="text-sm text-text">
                        {t.onboarding.moyenne.result.ceQueTuAsDit.delaiExamen[delaiExamen]}
                      </li>
                    )}
                    {lieuRevision && (
                      <li className="text-sm text-text">
                        {t.onboarding.moyenne.result.ceQueTuAsDit.lieuRevision[lieuRevision]}
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {blocages.length > 0 && (
                <div className="mt-4 rounded-xl bg-bg-card p-4 text-left">
                  <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                    {t.onboarding.moyenne.result.commentReviixAide.title}
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {blocages.map((value) => (
                      <li key={value} className="text-sm text-text">
                        {t.onboarding.moyenne.result.commentReviixAide.parBlocage[value]}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="mt-4 text-center text-xs text-text-muted">{t.onboarding.moyenne.result.disclaimer}</p>
            </div>
            {error && <p className="mt-4 text-sm text-danger">{error}</p>}
            {(calcResult.kind === "very-ambitious" || calcResult.kind === "progressive") &&
              calcResult.suggestedGoal20 !== undefined && (
                <Button
                  className="mt-6 w-full"
                  variant="outline"
                  onClick={() => adoptSuggestedObjectif(calcResult.suggestedGoal20!)}
                >
                  {t.examen.wizard.result.aimForMilestoneButton(formatGrade(calcResult.suggestedGoal20, scale, locale))}
                </Button>
              )}
            <Button
              className={
                (calcResult.kind === "very-ambitious" || calcResult.kind === "progressive") &&
                calcResult.suggestedGoal20 !== undefined
                  ? "mt-3 w-full"
                  : "mt-6 w-full"
              }
              onClick={handleFinish}
              disabled={submitting}
            >
              {submitting
                ? t.onboarding.moyenne.result.finishing
                : isSubscribed
                  ? t.onboarding.moyenne.result.finish
                  : t.onboarding.moyenne.result.discoverReviix}
            </Button>
          </div>
        )}

        {step === "trialCourse" && (
          <div className={TRIAL_CONTENT_BOTTOM_PADDING}>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
              {t.onboarding.trial.ficheExempleLabel}
            </p>
            <h1 className="mt-1 font-heading text-2xl font-semibold">{t.onboarding.trial.title}</h1>
            <p className="mt-2 text-sm text-text-muted">{t.onboarding.trial.course.subtitle}</p>
            <div className="mt-6 flex flex-col gap-3">
              {TRIAL_COURSE_IDS.map((id) => (
                <ChoiceCard
                  key={id}
                  title={DEMO_COURSES[id].nom}
                  selected={trialCourseId === id}
                  onClick={() => setTrialCourseId(id)}
                />
              ))}
            </div>
            <TrialNextButton
              onClick={handleTrialCourseNext}
              disabled={!trialCourseId}
              label={t.onboarding.trial.next}
            />
          </div>
        )}

        {step === "trialAnalyzing" && (
          <div className={TRIAL_CONTENT_BOTTOM_PADDING}>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
              {t.onboarding.trial.ficheExempleLabel}
            </p>
            <h1 className="mt-1 mb-6 font-heading text-2xl font-semibold">{t.onboarding.trial.title}</h1>
            <AnalyzingScreen
              key={trialAnalysisRun}
              totalDurationMs={TRIAL_ANALYZING_DURATION_MS}
              spinnerLabel={t.onboarding.trial.analyzing.spinnerLabel}
              items={[
                t.onboarding.trial.analyzing.step1,
                t.onboarding.trial.analyzing.step2,
                t.onboarding.trial.analyzing.step3,
              ]}
              onDone={() => {
                saveTrialProgress({ trialStep: "fiche" });
                setStep("trialFiche");
              }}
            />
            <TrialNextButton onClick={() => {}} disabled label={t.onboarding.trial.next} />
          </div>
        )}

        {step === "trialFiche" && selectedTrialCourse && (
          <TrialFicheScreen
            course={selectedTrialCourse}
            labelText={t.onboarding.trial.ficheExempleLabel}
            titleText={t.onboarding.trial.title}
            aRetenirLabel={t.fiches.aRetenir}
            highlightLabels={t.fiches.highlightLegend}
            nextLabel={t.onboarding.trial.next}
            onNext={handleTrialFicheNext}
          />
        )}

        {step === "trialExamen" && selectedTrialCourse && (
          <div className={TRIAL_CONTENT_BOTTOM_PADDING}>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
              {t.onboarding.trial.ficheExempleLabel}
            </p>
            <h1 className="mt-1 font-heading text-2xl font-semibold">{t.onboarding.trial.title}</h1>
            <p className="mt-2 text-sm text-text-muted">{t.onboarding.trial.examen.subtitle}</p>
            <div className="mt-6">
              <CalendarPicker value={trialExamenDate} onChange={setTrialExamenDate} />
            </div>
            {trialExamenDate &&
              (() => {
                const ficheCount = selectedTrialCourse.contenu.plan.reduce(
                  (sum, section) => sum + section.sousPoints.length,
                  0,
                );
                const trialCalc = computeStudyPlan({
                  currentAverage20: moyenneActuelle,
                  goal20: moyenneObjectif,
                  ficheCount,
                  daysUntilExam: daysUntil(trialExamenDate),
                  revisionJoursSemaine: ASSUMED_DAYS_PER_WEEK,
                });
                return (
                  <p className="mt-4 text-sm text-text-muted">
                    {t.onboarding.trial.examen.estimate(
                      t.examen.wizard.result.minutes(Math.round(trialCalc.minutesPerDay)),
                    )}
                  </p>
                );
              })()}
            <TrialNextButton
              onClick={handleTrialExamenNext}
              disabled={!trialExamenDate}
              label={t.onboarding.trial.next}
            />
          </div>
        )}

        {step === "trialPlanning" && selectedTrialCourse && trialExamenDate && (
          <TrialPlanningScreen
            course={selectedTrialCourse}
            examenDate={trialExamenDate}
            labelText={t.onboarding.trial.ficheExempleLabel}
            titleText={t.onboarding.trial.title}
            nextLabel={t.onboarding.trial.next}
            onNext={handleTrialPlanningNext}
          />
        )}

        {step === "trialQuiz" && selectedTrialCourse && (
          <div className={TRIAL_CONTENT_BOTTOM_PADDING}>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
              {t.onboarding.trial.ficheExempleLabel}
            </p>
            <h1 className="mt-1 mb-6 font-heading text-2xl font-semibold">{t.onboarding.trial.title}</h1>
            {[0, 1].map((qIndex) => {
              if (qIndex > trialQuizIndex && !trialQuizConfirmed[0]) return null;
              const question = selectedTrialCourse.quiz[qIndex];
              const confirmed = trialQuizConfirmed[qIndex];
              const selected = qIndex === trialQuizIndex ? trialQuizSelected : trialQuizAnswers[qIndex];
              const isCorrect = selected === question.reponseIndex;
              return (
                <Card key={qIndex} className="mb-4">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-text-muted">
                    {t.quiz.questionProgress(qIndex + 1, 2)}
                  </p>
                  <h2 className="mb-5 font-heading text-xl font-semibold">{question.question}</h2>
                  <div className="flex flex-col gap-2">
                    {question.choix.map((choice, i) => {
                      const isSelected = selected === i;
                      const showState = confirmed && (i === question.reponseIndex || isSelected);
                      return (
                        <button
                          key={i}
                          type="button"
                          disabled={confirmed}
                          onClick={() => qIndex === trialQuizIndex && chooseTrialQuizAnswer(i)}
                          className={`rounded-lg border px-4 py-3 text-left transition-colors ${
                            showState
                              ? i === question.reponseIndex
                                ? "border-success bg-success/15"
                                : "border-danger bg-danger/15"
                              : isSelected
                                ? "border-accent bg-accent/10"
                                : "border-border bg-bg-elevated hover:border-accent"
                          }`}
                        >
                          {choice}
                        </button>
                      );
                    })}
                  </div>
                  {confirmed && (
                    <div
                      className={`mt-4 rounded-lg border p-4 text-sm ${
                        isCorrect ? "border-success/50 bg-success/10" : "border-danger/50 bg-danger/10"
                      }`}
                    >
                      <p className="mb-1 font-semibold">{isCorrect ? t.quiz.correctAnswer : t.quiz.wrongAnswer}</p>
                      <p>{question.explication}</p>
                    </div>
                  )}
                  {!confirmed && qIndex === trialQuizIndex && (
                    <div className="mt-5 flex justify-end">
                      <Button disabled={selected === null} onClick={confirmTrialQuizAnswer}>
                        {t.quiz.confirmButton}
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })}
            {trialQuizConfirmed[0] && trialQuizConfirmed[1] && (
              <p className="text-center font-heading text-lg font-semibold text-accent">
                {t.onboarding.trial.quiz.score(
                  [trialQuizAnswers[0], trialQuizAnswers[1]].filter(
                    (a, i) => a === selectedTrialCourse.quiz[i].reponseIndex,
                  ).length,
                )}
              </p>
            )}
            <TrialNextButton
              onClick={handleTrialQuizNext}
              disabled={!(trialQuizConfirmed[0] && trialQuizConfirmed[1])}
              label={t.onboarding.trial.next}
            />
          </div>
        )}

        {step === "trialPaiement" && (
          <div>
            <h1 className="font-heading text-2xl font-semibold">{t.onboarding.trial.paiement.title}</h1>
            <p className="mt-2 text-sm text-text-muted">{t.onboarding.trial.paiement.subtitle}</p>
            <div className="mt-6">
              <PricingCards />
            </div>
            <button
              type="button"
              onClick={handleContinueWithoutSubscription}
              className="mt-6 w-full text-center text-sm text-text-muted underline-offset-2 hover:text-accent hover:underline"
            >
              {t.onboarding.trial.paiement.continueWithoutSubscription}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
