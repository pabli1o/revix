"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ChoiceCard } from "@/components/ui/choice-card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useCountUp } from "@/components/ui/use-count-up";
import { AnalyzingScreen } from "@/components/ui/analyzing-screen";
import { Confetti } from "@/components/ui/confetti";
import { GradeSlider } from "@/components/examen/grade-slider";
import { CalendarPicker } from "@/components/planning/calendar-picker";
import { consumeResumeFicheCreation } from "@/components/fiches/new/resume-flag";
import { clearDraftSources, saveDraftSources } from "@/components/fiches/new/local-draft";
import { SourcePicker, makeTextSource, type PendingSource } from "@/components/fiches/new/source-picker";
import { saveLocalOnboarding, loadLocalOnboarding, clearLocalOnboarding } from "./local-onboarding";
import { FloatingNextButton, FLOATING_CONTENT_BOTTOM_PADDING } from "./floating-next-button";
import { TrialLoadingScreen } from "./trial-loading-screen";
import { TrialFicheScreen } from "./trial-fiche-screen";
import { TrialPlanningScreen } from "./trial-planning-screen";
import { TrialQuizScreen } from "./trial-quiz-screen";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useLocale } from "@/components/i18n/locale-provider";
import { resolveGradeScale, formatGrade } from "@/lib/i18n/grade-scale";
import type { ClasseCycle } from "@/lib/supabase/database.types";
import {
  computeGeneralStudyPlan,
  clampGrade,
  roundToGradeStep,
  type GeneralGoalCalcResult,
} from "@/lib/examen/goal-calc";
import { PricingCards } from "@/components/abonnement/pricing-cards";
import { DEMO_COURSES } from "@/lib/onboarding/demo-course";
import { computeTrialExamenEstimate } from "@/lib/onboarding/trial-estimate";
import {
  BLOCAGE_OPTIONS,
  FREQUENCE_REVISION_OPTIONS,
  METHODE_ACTUELLE_OPTIONS,
  DELAI_EXAMEN_OPTIONS,
  LIEU_REVISION_OPTIONS,
  TRIAL_COURSE_IDS,
  type BlocageOption,
  type FrequenceRevisionOption,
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

export type Step =
  | "classe"
  | "niveau"
  | "prenom"
  | "blocages"
  | "frequenceRevision"
  | "methodeActuelle"
  | "delaiExamen"
  | "lieuRevision"
  | "moyenneActuelle"
  | "moyenneObjectif"
  | "analyzing"
  | "result"
  | "trialCourse"
  | "trialAnalyzing"
  | "trialFiche"
  | "trialExamen"
  | "trialPlanning"
  | "trialQuiz"
  | "trialAccroche"
  | "trialCreation"
  | "trialPaiement";

/** Maps a persisted TrialStep (profiles.onboarding_reponses.trialStep —
 * see lib/onboarding/qualification.ts) to this wizard's own Step values,
 * used by app/onboarding/page.tsx to resume mid-trial. The two sets of
 * strings differ (TrialStep has no "trial" prefix) precisely so the DB
 * value stays a plain, screen-agnostic log of progress rather than
 * coupling the stored data to this component's internal naming. */
export const TRIAL_STEP_TO_STEP: Record<TrialStep, Step> = {
  course: "trialCourse",
  analyzing: "trialAnalyzing",
  fiche: "trialFiche",
  examen: "trialExamen",
  planning: "trialPlanning",
  quiz: "trialQuiz",
  accroche: "trialAccroche",
  creation: "trialCreation",
  paiement: "trialPaiement",
  // Never actually read — app/onboarding/page.tsx only consults this map
  // when the trial isn't finished yet, and "done" always means it is.
  done: "trialPaiement",
};
// Every personalization question comes before the 2 moyenne screens,
// which are always last right before the analyzing animation — see the
// brief's reordering. (analyzing/result/trial* are deliberately excluded:
// they've never shown the form progress bar.)
const STEP_ORDER: Step[] = [
  "classe",
  "niveau",
  "prenom",
  "blocages",
  "frequenceRevision",
  "methodeActuelle",
  "delaiExamen",
  "lieuRevision",
  "moyenneActuelle",
  "moyenneObjectif",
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
  frequenceRevision?: FrequenceRevisionOption | null;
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
  const [calcResult, setCalcResult] = useState<GeneralGoalCalcResult | null>(null);
  const [analysisRun, setAnalysisRun] = useState(0);

  // Every personalization screen (see lib/onboarding/qualification.ts) —
  // asked right after signup, before "moyenne actuelle"/"moyenne visée"
  // (the brief's reordering — both moyenne screens are always last).
  const [frequenceRevision, setFrequenceRevision] = useState<FrequenceRevisionOption | null>(
    prefill?.frequenceRevision ?? null,
  );
  const [methodeActuelle, setMethodeActuelle] = useState<MethodeActuelleOption | null>(
    prefill?.methodeActuelle ?? null,
  );
  const [delaiExamen, setDelaiExamen] = useState<DelaiExamenOption | null>(prefill?.delaiExamen ?? null);
  const [lieuRevision, setLieuRevision] = useState<LieuRevisionOption | null>(prefill?.lieuRevision ?? null);

  // Whether a real moyenne has actually been saved — true immediately on
  // resume (prefill carries the profile's real value) or once
  // handleMoyenneActuelleContinue's own POST succeeds. Distinct from the
  // local `moyenneActuelle` state itself, which always holds a number
  // (defaults to 10) even before anything was ever answered — used by the
  // trial's payment screen (item A) to decide whether to show the
  // personalized headline or its no-moyenne fallback.
  const [moyenneAnswered, setMoyenneAnswered] = useState(prefill?.moyenneGeneraleDepart != null);

  // The "Découvrir Reviix" trial (non-subscribers only — see handleFinish).
  const [trialCourseId, setTrialCourseId] = useState<TrialCourseId | null>(prefill?.trialCourseId ?? null);
  const [trialAnalysisRun, setTrialAnalysisRun] = useState(0);
  const [trialExamenDate, setTrialExamenDate] = useState<string | null>(prefill?.trialExamenDate ?? null);
  // The trial's own "teste avec ton propre cours" creation screen (item B
  // of the brief) — the real add-PDF/photo/texte widget, pre-payment, no
  // Claude call. Never prefilled: it never needs to resume mid-screen the
  // way the rest of the trial does (see TRIAL_STEP_TO_STEP — "creation"
  // just re-renders this same empty picker; nothing was generated yet to
  // lose by restarting it).
  const [trialSources, setTrialSources] = useState<PendingSource[]>([]);
  const [trialTextDraft, setTrialTextDraft] = useState("");
  const [trialCreationSaving, setTrialCreationSaving] = useState(false);
  const [trialCreationError, setTrialCreationError] = useState<string | null>(null);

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

  /** Selecting only sets the answer — the floating button advances (see
   * handleClasseContinue/handleNiveauContinue below), consistent with
   * every other single-choice screen. */
  function chooseCycle(value: ClasseCycle) {
    if (value !== cycle) {
      setNiveau("");
      setSuperieurText("");
    }
    setCycle(value);
  }

  function handleClasseContinue() {
    if (!cycle) return;
    setStep("niveau");
  }

  function chooseNiveau(value: string) {
    setNiveau(value);
  }

  function handleNiveauContinue() {
    if (!canGoPrenom) return;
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
    setStep("blocages");
  }

  /** Authenticated-only from here on (anonymous mode never reaches past
   * prénom — see handlePrenomContinue above) — each remaining screen
   * saves straight to the profile as it's answered, "au fil des écrans",
   * rather than waiting for the final "Terminer". Every personalization
   * screen now comes before "moyenne actuelle"/"moyenne visée" (the
   * brief's reordering) — blocages first, then the 4 handlers below. */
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
    setStep("frequenceRevision");
  }

  async function handleFrequenceRevisionContinue() {
    if (!frequenceRevision) return;
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ frequenceRevision }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      return;
    }
    setStep("methodeActuelle");
  }

  async function handleMethodeActuelleContinue() {
    if (!methodeActuelle) return;
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ methodeActuelle }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      return;
    }
    setStep("delaiExamen");
  }

  async function handleDelaiExamenContinue() {
    if (!delaiExamen) return;
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delaiExamen }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      return;
    }
    setStep("lieuRevision");
  }

  async function handleLieuRevisionContinue() {
    if (!lieuRevision) return;
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lieuRevision }),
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
    setMoyenneAnswered(true);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.onboarding.genericError);
      return;
    }
    setStep("moyenneObjectif");
  }

  /** The last personalization screen — now that every question that could
   * inform the result screen is in, this also computes the actual plan
   * and moves straight to the analyzing animation (previously a separate
   * trailing qualification screen did this; those screens now all come
   * BEFORE the moyenne screens — see the brief's reordering). */
  async function handleObjectifValidate() {
    if (!cycle) return;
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
        frequenceRevision,
        methodeActuelle,
        delaiExamen,
        lieuRevision,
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
    saveTrialProgress({ trialStep: "accroche" });
    setStep("trialAccroche");
  }

  function handleTrialAccrocheNext() {
    saveTrialProgress({ trialStep: "creation" });
    setStep("trialCreation");
  }

  /** Text left in the box still counts as a source, mirroring
   * creation-flow.tsx's addPendingTextIfAny exactly — same UX, same
   * reasoning (see that file's doc comment). */
  function addTrialPendingTextIfAny(): PendingSource[] {
    const trimmed = trialTextDraft.trim();
    if (!trimmed) return trialSources;
    const next = [...trialSources, makeTextSource(trimmed, t.fiches.typedNotesName)];
    setTrialSources(next);
    setTrialTextDraft("");
    return next;
  }

  /** "Créer une fiche" on the trial's own course-creation screen — never
   * calls the real generation endpoint (no Claude call at this stage, per
   * the brief): persists whatever the student added to the same local
   * IndexedDB draft the real /fiches/new page already knows how to resume
   * from (components/fiches/new/local-draft.ts — normally used to survive
   * an anonymous visitor's trip through signup), then opens the payment
   * screen. If they go on to actually subscribe, PricingCards' checkout
   * redirect (resumeLocalDraft below) sends them to
   * /fiches/new?resume=1, which loads this exact draft and lets them
   * finish for real with the course already there — no do-over. */
  async function handleTrialCreateFiche() {
    const effectiveSources = addTrialPendingTextIfAny();
    if (effectiveSources.length === 0) return;

    setTrialCreationError(null);
    setTrialCreationSaving(true);
    try {
      const { dropped } = await saveDraftSources(effectiveSources);
      if (dropped.length > 0) {
        const remaining = effectiveSources.filter((s) => !dropped.some((d) => d.id === s.id));
        setTrialSources(remaining);
        setTrialCreationError(t.fiches.droppedSources(dropped.map((d) => d.nom)));
        if (remaining.length === 0) return;
      }
    } catch (err) {
      console.error("[wizard] handleTrialCreateFiche: saveDraftSources() failed:", err);
      setTrialCreationError(t.fiches.draftSaveFailedBeforeSignup);
      return;
    } finally {
      setTrialCreationSaving(false);
    }

    saveTrialProgress({ trialStep: "paiement" });
    setStep("trialPaiement");
  }

  function handleContinueWithoutSubscription() {
    saveTrialProgress({ trialStep: "done" });
    router.push("/fiches");
  }

  const canGoPrenom = cycle === "superieur" ? superieurText.trim().length > 0 : niveau.trim().length > 0;
  const canFinish = prenom.trim().length > 0;

  const animatedHoursPerWeek = useCountUp(calcResult?.hoursPerWeek ?? 0);
  const animatedMinutesPerDay = useCountUp(calcResult?.minutesPerDay ?? 0);

  const formStepIndex = STEP_ORDER.indexOf(step);
  const showProgressBar = formStepIndex >= 0;

  // The example fiche renders full width, outside the wizard's usual
  // bordered card — a real fiche on /fiches/[id] isn't itself inside
  // another card, and nesting the fiche's own notebook-paper card inside
  // the wizard's rounded/bordered/shadowed max-w-lg card made it cramped
  // ("carte dans une carte", per the brief). Same page padding the authed
  // app shell gives a real fiche page (app/(app)/layout.tsx's
  // `px-4 py-6 md:px-10 md:py-10`).
  if (step === "trialFiche" && selectedTrialCourse) {
    return (
      <div className="notebook-paper min-h-screen px-4 py-6 md:px-10 md:py-10">
        <div className="mb-4 flex justify-end">
          <LanguageSwitcher />
        </div>
        <TrialFicheScreen
          course={selectedTrialCourse}
          labelText={t.onboarding.trial.ficheExempleLabel}
          titleText={t.onboarding.trial.fiche.title}
          aRetenirLabel={t.fiches.aRetenir}
          highlightLabels={t.fiches.highlightLegend}
          nextLabel={t.onboarding.trial.next}
          onNext={handleTrialFicheNext}
        />
      </div>
    );
  }

  return (
    <div className="notebook-paper flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-bg-card p-8 shadow-xl">
        <div className="mb-4 flex justify-end">
          <LanguageSwitcher />
        </div>
        {showProgressBar && <ProgressBar step={formStepIndex + 1} total={STEP_ORDER.length} />}

        {step === "classe" && (
          <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
            <h1 className="font-heading text-2xl font-semibold">{t.onboarding.classe.title}</h1>
            <p className="mt-1 text-sm text-text-muted">{t.onboarding.classe.subtitle}</p>

            <div className="mt-6 flex flex-col gap-3">
              {CYCLE_VALUES.map((value) => (
                <ChoiceCard
                  key={value}
                  title={t.onboarding.classe.options[value].label}
                  description={t.onboarding.classe.options[value].description}
                  selected={cycle === value}
                  onClick={() => chooseCycle(value)}
                />
              ))}
            </div>
            <FloatingNextButton onClick={handleClasseContinue} disabled={!cycle} label={t.onboarding.classe.continuer} />
          </div>
        )}

        {step === "niveau" && (
          <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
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
              </div>
            ) : (
              <div className="mt-6 flex flex-col gap-3">
                {(cycle === "college" ? t.onboarding.niveau.collegeNiveaux : t.onboarding.niveau.lyceeNiveaux).map(
                  (value) => (
                    <ChoiceCard
                      key={value}
                      title={value}
                      selected={niveau === value}
                      onClick={() => chooseNiveau(value)}
                    />
                  ),
                )}
              </div>
            )}
            <FloatingNextButton onClick={handleNiveauContinue} disabled={!canGoPrenom} label={t.onboarding.niveau.continuer} />
          </div>
        )}

        {step === "prenom" && (
          <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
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
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
            <FloatingNextButton
              onClick={handlePrenomContinue}
              disabled={!canFinish || submitting}
              label={t.onboarding.prenom.continuer}
            />
          </div>
        )}

        {step === "blocages" && (
          <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
            <button
              type="button"
              onClick={() => setStep("prenom")}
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
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
            <FloatingNextButton
              onClick={handleBlocagesContinue}
              disabled={blocages.length === 0 || submitting}
              label={t.onboarding.blocages.continuer}
            />
          </div>
        )}

        {step === "frequenceRevision" && (
          <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
            <button
              type="button"
              onClick={() => setStep("blocages")}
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
                  onClick={() => setFrequenceRevision(value)}
                />
              ))}
            </div>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
            <FloatingNextButton
              onClick={handleFrequenceRevisionContinue}
              disabled={!frequenceRevision || submitting}
              label={t.onboarding.frequenceRevision.continuer}
            />
          </div>
        )}

        {step === "methodeActuelle" && (
          <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
            <button
              type="button"
              onClick={() => setStep("frequenceRevision")}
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
                  onClick={() => setMethodeActuelle(value)}
                />
              ))}
            </div>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
            <FloatingNextButton
              onClick={handleMethodeActuelleContinue}
              disabled={!methodeActuelle || submitting}
              label={t.onboarding.methodeActuelle.continuer}
            />
          </div>
        )}

        {step === "delaiExamen" && (
          <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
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
                  onClick={() => setDelaiExamen(value)}
                />
              ))}
            </div>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
            <FloatingNextButton
              onClick={handleDelaiExamenContinue}
              disabled={!delaiExamen || submitting}
              label={t.onboarding.delaiExamen.continuer}
            />
          </div>
        )}

        {step === "lieuRevision" && (
          <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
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
                  onClick={() => setLieuRevision(value)}
                />
              ))}
            </div>
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
            <FloatingNextButton
              onClick={handleLieuRevisionContinue}
              disabled={!lieuRevision || submitting}
              label={t.onboarding.lieuRevision.continuer}
            />
          </div>
        )}

        {step === "moyenneActuelle" && (
          <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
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
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
            <FloatingNextButton
              onClick={handleMoyenneActuelleContinue}
              disabled={submitting}
              label={t.onboarding.moyenne.actuelle.continuer}
            />
          </div>
        )}

        {step === "moyenneObjectif" && (
          <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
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
            {error && <p className="mt-3 text-sm text-danger">{error}</p>}
            <FloatingNextButton
              onClick={handleObjectifValidate}
              disabled={submitting}
              label={t.onboarding.moyenne.objectif.valider}
            />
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
          <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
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

              {(frequenceRevision || methodeActuelle || delaiExamen || lieuRevision) && (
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
            <FloatingNextButton
              onClick={handleFinish}
              disabled={submitting}
              label={
                submitting
                  ? t.onboarding.moyenne.result.finishing
                  : isSubscribed
                    ? t.onboarding.moyenne.result.finish
                    : t.onboarding.moyenne.result.discoverReviix
              }
            />
          </div>
        )}

        {step === "trialCourse" && (
          <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
              {t.onboarding.trial.ficheExempleLabel}
            </p>
            <h1 className="mt-1 font-heading text-2xl font-semibold">{t.onboarding.trial.course.title}</h1>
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
            <FloatingNextButton
              onClick={handleTrialCourseNext}
              disabled={!trialCourseId}
              label={t.onboarding.trial.next}
            />
          </div>
        )}

        {step === "trialAnalyzing" && (
          <TrialLoadingScreen
            key={trialAnalysisRun}
            labelText={t.onboarding.trial.ficheExempleLabel}
            phases={[
              t.onboarding.trial.loading.phase1,
              t.onboarding.trial.loading.phase2,
              t.onboarding.trial.loading.phase3,
            ]}
            nextLabel={t.onboarding.trial.next}
            onDone={() => {
              saveTrialProgress({ trialStep: "fiche" });
              setStep("trialFiche");
            }}
          />
        )}

        {step === "trialExamen" && selectedTrialCourse && (
          <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
              {t.onboarding.trial.ficheExempleLabel}
            </p>
            <h1 className="mt-1 font-heading text-2xl font-semibold">{t.onboarding.trial.examen.title}</h1>
            <div className="mt-6">
              <CalendarPicker value={trialExamenDate} onChange={setTrialExamenDate} />
            </div>
            {trialExamenDate &&
              (() => {
                const trialCalc = computeTrialExamenEstimate(
                  moyenneActuelle,
                  moyenneObjectif,
                  trialExamenDate,
                  ASSUMED_DAYS_PER_WEEK,
                );
                // computeStudyPlan already flags an unreasonable result as
                // "excessive-load" (past MAX_REASONABLE_HOURS_PER_DAY) — an
                // honest sentence instead of the raw number in that case.
                return (
                  <p className="mt-4 text-sm text-text-muted">
                    {trialCalc.kind === "excessive-load"
                      ? t.onboarding.trial.examen.estimateCapped
                      : t.onboarding.trial.examen.estimate(
                          t.examen.wizard.result.minutes(Math.round(trialCalc.minutesPerDay)),
                        )}
                  </p>
                );
              })()}
            <FloatingNextButton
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
            titleText={t.onboarding.trial.planning.title}
            nextLabel={t.onboarding.trial.next}
            onNext={handleTrialPlanningNext}
          />
        )}

        {step === "trialQuiz" && selectedTrialCourse && (
          <TrialQuizScreen
            course={selectedTrialCourse}
            labelText={t.onboarding.trial.ficheExempleLabel}
            titleText={t.onboarding.trial.quiz.title}
            nextLabel={t.onboarding.trial.next}
            onFinished={handleTrialQuizNext}
          />
        )}

        {step === "trialAccroche" && (
          <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
            <h1 className="mt-1 font-heading text-2xl font-semibold">{t.onboarding.trial.accroche.title}</h1>
            <p className="mt-2 text-sm text-text-muted">{t.onboarding.trial.accroche.body}</p>
            <FloatingNextButton onClick={handleTrialAccrocheNext} disabled={false} label={t.onboarding.trial.next} />
          </div>
        )}

        {step === "trialCreation" && (
          <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
              {t.onboarding.trial.creation.label}
            </p>
            <h1 className="mt-1 font-heading text-2xl font-semibold">{t.onboarding.trial.creation.title}</h1>
            <Card className="mt-6">
              <SourcePicker
                sources={trialSources}
                onChange={setTrialSources}
                deferUpload={false}
                textDraft={trialTextDraft}
                onTextDraftChange={setTrialTextDraft}
              />
              {trialCreationError && (
                <p className="mt-4 rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
                  {trialCreationError}
                </p>
              )}
              <Button
                className="mt-6 w-full"
                disabled={
                  (trialSources.length === 0 && trialTextDraft.trim().length === 0) || trialCreationSaving
                }
                onClick={handleTrialCreateFiche}
              >
                {trialCreationSaving ? t.fiches.oneInstant : t.onboarding.trial.creation.createButton}
              </Button>
              {trialSources.length === 0 && trialTextDraft.trim().length === 0 && (
                <p className="mt-2 text-center text-sm text-text-muted">{t.fiches.generateDisabledReason}</p>
              )}
            </Card>
          </div>
        )}

        {step === "trialPaiement" && (
          <div>
            <h1 className="font-heading text-2xl font-semibold">
              {moyenneAnswered
                ? t.onboarding.trial.paiement.headline(
                    formatGrade(moyenneActuelle, scale, locale),
                    formatGrade(moyenneObjectif, scale, locale),
                  )
                : t.onboarding.trial.paiement.headlineNoMoyenne}
            </h1>
            <p className="mt-2 text-xs text-text-muted">{t.onboarding.trial.paiement.disclaimer}</p>
            <h2 className="mt-6 font-heading text-xl font-semibold">{t.onboarding.trial.paiement.title}</h2>
            <p className="mt-2 text-sm text-text-muted">{t.onboarding.trial.paiement.subtitle}</p>
            <div className="mt-6">
              <PricingCards resumeLocalDraft />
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
