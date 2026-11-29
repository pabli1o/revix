import { detectHighlightKinds } from "@/components/fiches/rich-text";
import { renderFicheSection, FicheARetenirBox, FicheReaderCard } from "@/components/fiches/fiche-reader";
import type { DemoCourse } from "@/lib/onboarding/demo-course";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { FloatingNextButton, FLOATING_CONTENT_BOTTOM_PADDING } from "./floating-next-button";

/**
 * The trial's "fiche d'exemple" screen (see wizard.tsx's "trialFiche"
 * step) — renders with the exact same FicheReaderCard/section/highlight
 * markup as a real, subscribed fiche (components/fiches/fiche-viewer.tsx),
 * on the hardcoded demo content instead of a real AI-generated one. No
 * blur, no export/delete actions and no PricingModal here — those are
 * real-fiche-only concerns the trial has no use for. Rendered by wizard.tsx
 * full-width, outside the wizard's usual bordered card, so this doesn't
 * end up as a card nested inside another card — the same page padding and
 * the fiche's own card are what a real fiche page looks like on mobile.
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
    <div className={`mx-auto max-w-2xl ${FLOATING_CONTENT_BOTTOM_PADDING}`}>
      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">{labelText}</p>
      <h1 className="mt-1 mb-6 font-heading text-2xl font-semibold">{titleText}</h1>

      <FicheReaderCard
        labelNode={null}
        titre={course.ficheTitre}
        highlightKinds={highlightKinds}
        highlightLabels={highlightLabels}
      >
        <div className="flex flex-col gap-8">
          {course.contenu.plan.map((section) =>
            renderFicheSection(
              section,
              section.sousPoints.map((sp) => ({ sp, texte: sp.texte })),
              `${section.numero}`,
            ),
          )}
        </div>
        <FicheARetenirBox label={aRetenirLabel} points={course.contenu.aRetenir} />
      </FicheReaderCard>

      <FloatingNextButton onClick={onNext} disabled={false} label={nextLabel} />
    </div>
  );
}
