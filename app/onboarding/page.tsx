import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OnboardingWizard, TRIAL_STEP_TO_STEP, type Step } from "@/components/onboarding/wizard";
import { getSubscriptionInfo } from "@/lib/subscription/gate";
import type { OnboardingReponses } from "@/lib/onboarding/qualification";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // No account yet: reached from a call to action on the landing page
  // (see app/page.tsx / components/marketing/landing-page.tsx), never a
  // redirect — answers are kept in the browser, nothing to check
  // server-side (see OnboardingWizard's "anonymous" mode). Those CTAs
  // always carry ?nouveau=1 so a returning visitor always restarts here;
  // the wizard itself handles that param (and the one genuine mid-flow
  // resume case) client-side.
  if (!user) {
    return <OnboardingWizard mode="anonymous" />;
  }

  const [{ data: profile }, subscription] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "onboarding_completed, prenom, classe_cycle, classe_niveau, moyenne_generale_depart, objectif_moyenne, onboarding_reponses",
      )
      .eq("id", user.id)
      .maybeSingle(),
    getSubscriptionInfo(user.id),
  ]);

  const reponses: OnboardingReponses = (profile?.onboarding_reponses as OnboardingReponses | null) ?? {};

  // onboarding_completed flips true once the qualification/moyenne part
  // is done (see components/onboarding/wizard.tsx's handleFinish) — for a
  // subscriber that's the whole story, straight to /fiches. A
  // non-subscriber instead continues into the "Découvrir Reviix" trial
  // right there in the same wizard (no free real generation anymore —
  // see lib/subscription/gate.ts), so onboarding_completed alone isn't
  // enough to redirect away: only once the trial itself is also done
  // (reponses.trialStep === "done", set when "Continuer sans abonnement"
  // is clicked) or the account is now subscribed (picked a plan from the
  // trial's own payment screen) does this become the normal "nothing
  // left to do here" case.
  const trialFinished = subscription.isActive || !reponses.trialStep || reponses.trialStep === "done";
  if (profile?.onboarding_completed && trialFinished) {
    redirect("/fiches");
  }

  // Signup now happens right after the prénom step (see
  // components/onboarding/wizard.tsx's handlePrenomContinue), and the
  // flow no longer asks for a rhythm at all (see ASSUMED_DAYS_PER_WEEK),
  // so an authenticated-but-incomplete profile falls into one of these
  // checkpoints. All 5 personalization screens now come BEFORE the two
  // moyenne screens (see wizard.tsx's STEP_ORDER) — the order below
  // mirrors that:
  //  - classe_cycle still null: signup happened without ever doing
  //    onboarding at all (e.g. a direct visit to /signup) — start from
  //    the very first question.
  //  - classe_cycle set, one of the 5 personalization screens not yet
  //    answered: resume at the first missing one — each saves its own
  //    jsonb key as it's answered (see wizard.tsx), a precise signal.
  //  - all 5 answered, moyenne_generale_depart still null: resume at
  //    "moyenneActuelle", the first of the two now-last screens.
  //  - moyenne_generale_depart set: resume at "moyenneObjectif", the
  //    final rung. Not a precise checkpoint — objectif_moyenne is
  //    NOT NULL DEFAULT 10 (migration 0016), so it can never distinguish
  //    "never touched" from "touched, then moved on" the way the nullable
  //    moyenne_generale_depart can. Re-confirming a quick slider pick is
  //    the accepted cost (this mirrors a pre-existing gap: analyzing/
  //    result were never separately resumable either).
  //  - onboarding_completed already true but the trial isn't finished
  //    (see trialFinished above): resume directly inside the trial, at
  //    reponses.trialStep (mapped through TRIAL_STEP_TO_STEP — the
  //    persisted TrialStep values and this wizard's own Step values are
  //    deliberately different strings, see wizard.tsx) — never re-asking
  //    the qualification/moyenne questions it already answered to get
  //    there.
  //
  // Three personalization questions were removed as duplicates
  // (methodeRevision, prochainExamen, difficulteRevision — see
  // lib/onboarding/qualification.ts's doc comment). A profile that still
  // carries those stale jsonb keys from before this change is never
  // blocked: OnboardingReponses no longer has fields for them, this
  // checkpoint logic never reads them, and resuming simply re-asks the
  // surviving equivalent question if it wasn't separately answered.
  const initialStep: Step =
    profile?.onboarding_completed && !trialFinished && reponses.trialStep
      ? TRIAL_STEP_TO_STEP[reponses.trialStep]
      : !profile?.classe_cycle
        ? "classe"
        : !reponses.blocages
          ? "blocages"
          : !reponses.frequenceRevision
            ? "frequenceRevision"
            : !reponses.methodeActuelle
              ? "methodeActuelle"
              : !reponses.delaiExamen
                ? "delaiExamen"
                : !reponses.lieuRevision
                  ? "lieuRevision"
                  : profile?.moyenne_generale_depart == null
                    ? "moyenneActuelle"
                    : "moyenneObjectif";

  return (
    <OnboardingWizard
      mode="authenticated"
      initialStep={initialStep}
      isSubscribed={subscription.isActive}
      prefill={{
        prenom: profile?.prenom,
        classeCycle: profile?.classe_cycle,
        classeNiveau: profile?.classe_niveau,
        moyenneGeneraleDepart: profile?.moyenne_generale_depart,
        objectifMoyenne: profile?.objectif_moyenne,
        blocages: reponses.blocages,
        frequenceRevision: reponses.frequenceRevision,
        methodeActuelle: reponses.methodeActuelle,
        delaiExamen: reponses.delaiExamen,
        lieuRevision: reponses.lieuRevision,
        trialCourseId: reponses.trialCourseId,
        trialExamenDate: reponses.trialExamenDate,
      }}
    />
  );
}
