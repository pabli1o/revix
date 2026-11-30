"use client";

import { useLocale } from "@/components/i18n/locale-provider";
import type { TrialExamenEstimate } from "@/lib/onboarding/trial-estimate";

/**
 * The trial's "Reviix proposerait environ X minutes par jour" line, plus
 * the honest "it's only an example fiche" disclaimer underneath — shared
 * by the Examen screen and the Planning screen (wizard.tsx's
 * "trialExamen"/"trialPlanning" steps) so the two always render the exact
 * same estimate the exact same way. Both screens compute `estimate` via
 * the same lib/onboarding/trial-estimate.ts helper with the same inputs,
 * which is what actually guarantees the number itself matches — this
 * component only guarantees the display does too.
 */
export function TrialEstimateLine({ estimate }: { estimate: TrialExamenEstimate }) {
  const { t } = useLocale();

  return (
    <>
      <p className="mt-4 text-sm text-text-muted">
        {estimate.kind === "excessive-load"
          ? t.onboarding.trial.examen.estimateCapped
          : t.onboarding.trial.examen.estimate(t.examen.wizard.result.minutes(Math.round(estimate.minutesPerDay)))}
      </p>
      <p className="mt-1 text-xs text-text-muted">{t.onboarding.trial.estimateDisclaimer}</p>
    </>
  );
}
