import type { FicheSousPoint, FichePlanSection } from "@/lib/supabase/database.types";
import type { DemoCourse } from "@/lib/onboarding/demo-course";
import { RichText, detectHighlightKinds } from "@/components/fiches/rich-text";
import { HighlightLegend } from "@/components/fiches/highlight-legend";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { TrialNextButton, TRIAL_CONTENT_BOTTOM_PADDING } from "./trial-next-button";

function renderSousPointItem(sp: FicheSousPoint, key: string) {
  return (
    <li key={key} className="leading-relaxed">
      <span className="font-mono text-sm text-text-muted">{sp.lettre}. </span>
      <RichText text={sp.texte} />
    </li>
  );
}

function renderSection(section: FichePlanSection) {
  return (
    <section key={section.numero}>
      <h2 className="mb-3 font-heading text-xl font-semibold text-[#2D4A8A] underline decoration-[#2D4A8A66] underline-offset-4">
        {section.numero}. {section.titre}
      </h2>
      <ul className="flex flex-col gap-2 pl-1">
        {section.sousPoints.map((sp, i) => renderSousPointItem(sp, `${section.numero}-${i}`))}
      </ul>
    </section>
  );
}

/**
 * The trial's "fiche d'exemple" screen (see wizard.tsx's "trialFiche"
 * step) — the exact same rendering a real, subscribed fiche gets
 * (components/fiches/fiche-viewer.tsx's clear-section path: RichText's
 * 4 highlight colors, the legend, the "à retenir" box), on the hardcoded
 * demo content instead of a real AI-generated one. No blur, no export/
 * delete actions and no PricingModal here — those are real-fiche-only
 * concerns the trial has no use for.
 */
export function TrialFicheScreen({
  course,
  labelText,
  titleText,
  aRetenirLabel,
  highlightLabels,
  nextLabel,
  onNext,
}: {
  course: DemoCourse;
  labelText: string;
  titleText: string;
  aRetenirLabel: string;
  highlightLabels: Dictionary["fiches"]["highlightLegend"];
  nextLabel: string;
  onNext: () => void;
}) {
  const highlightKinds = detectHighlightKinds([
    ...course.contenu.plan.flatMap((section) => section.sousPoints.map((sp) => sp.texte)),
    ...course.contenu.aRetenir,
  ]);

  return (
    <div className={TRIAL_CONTENT_BOTTOM_PADDING}>
      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">{labelText}</p>
      <h1 className="mt-1 mb-6 font-heading text-2xl font-semibold">{titleText}</h1>

      <div className="notebook-paper-light mx-auto min-h-[60vh] max-w-2xl rounded-2xl border border-border p-6">
        <h2 className={`font-heading text-2xl font-semibold ${highlightKinds.size > 0 ? "mb-4" : "mb-8"}`}>
          {course.ficheTitre}
        </h2>
        <HighlightLegend kinds={highlightKinds} labels={highlightLabels} />

        <div className="flex flex-col gap-8">{course.contenu.plan.map((section) => renderSection(section))}</div>

        <div className="mt-10 rounded-xl border-2 border-dashed p-5" style={{ borderColor: "#1e3a5f99", backgroundColor: "#1e3a5f1a" }}>
          <h3 className="mb-2 font-heading text-lg font-semibold text-accent">{aRetenirLabel}</h3>
          <ul className="flex flex-col gap-1.5">
            {course.contenu.aRetenir.map((point, i) => (
              <li key={i} className="leading-relaxed">
                • <RichText text={point} />
              </li>
            ))}
          </ul>
        </div>
      </div>

      <TrialNextButton onClick={onNext} disabled={false} label={nextLabel} />
    </div>
  );
}
