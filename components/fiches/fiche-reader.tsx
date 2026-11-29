import type { FicheSousPoint, FichePlanSection } from "@/lib/supabase/database.types";
import type { HighlightKind } from "./rich-text";
import { RichText } from "./rich-text";
import { HighlightLegend } from "./highlight-legend";

/**
 * The exact look of a real fiche's body text — 17px with a comfortable
 * line-height (vs. the browser default ~16px/1.15 this used to inherit
 * silently) — shared by the real viewer (fiche-viewer.tsx) and the
 * onboarding trial's "fiche d'exemple" (trial-fiche-screen.tsx) so the two
 * render identically rather than the trial drifting into its own, smaller
 * styling over time.
 */
const BODY_TEXT_CLASS = "text-[17px] leading-[1.7]";

export function renderFicheSousPoint(sp: FicheSousPoint, texte: string, key: string) {
  if (!texte) return null;
  return (
    <li key={key} className={BODY_TEXT_CLASS}>
      <span className="font-mono text-sm text-text-muted">{sp.lettre}. </span>
      <RichText text={texte} />
    </li>
  );
}

export function renderFicheSection(
  section: FichePlanSection,
  items: { sp: FicheSousPoint; texte: string }[],
  key: string,
) {
  const rendered = items.map((it, i) => renderFicheSousPoint(it.sp, it.texte, `${key}-${i}`)).filter(Boolean);
  if (rendered.length === 0) return null;
  return (
    <section key={key}>
      {/* decoration-[#2D4A8A66] (alpha baked into the hex), not
         decoration-[#2D4A8A]/40: Tailwind v4 rewrites the "/40"
         opacity modifier into a lab() color, which html2canvas
         can't parse either — same trap as the highlighter and "À
         retenir" box, just easier to miss since it's on every
         section heading rather than a themed block. */}
      <h2 className="mb-3 font-heading text-2xl font-semibold text-[#2D4A8A] underline decoration-[#2D4A8A66] underline-offset-4">
        {section.numero}. {section.titre}
      </h2>
      <ul className="flex flex-col gap-2.5 pl-1">{rendered}</ul>
    </section>
  );
}

/** The "À retenir" dashed box at the end of a fiche — identical on the
 * real viewer and the trial's example fiche. */
export function FicheARetenirBox({ label, points }: { label: string; points: string[] }) {
  return (
    <div className="mt-10 rounded-xl border-2 border-dashed p-5" style={{ borderColor: "#1e3a5f99", backgroundColor: "#1e3a5f1a" }}>
      <h3 className="mb-2 font-heading text-lg font-semibold text-accent">{label}</h3>
      <ul className="flex flex-col gap-1.5">
        {points.map((point, i) => (
          <li key={i} className={BODY_TEXT_CLASS}>
            • <RichText text={point} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The fiche's own card: full width with small side margins on mobile
 * (the caller's page padding provides those margins — this card itself
 * just avoids adding a second layer of its own), matching /fiches/[id]'s
 * real reading surface exactly. `labelNode` is the small badge above the
 * title — different per caller: the real viewer's subject-colored "Fiche
 * de révision" tag, the trial's discreet "Fiche exemple" mono label. */
export function FicheReaderCard({
  labelNode,
  titre,
  highlightKinds,
  highlightLabels,
  children,
}: {
  labelNode: React.ReactNode;
  titre: string;
  highlightKinds: Set<HighlightKind>;
  highlightLabels: Record<HighlightKind, string>;
  children: React.ReactNode;
}) {
  return (
    <div className="notebook-paper-light mx-auto max-w-2xl rounded-2xl border border-border p-5 sm:p-6 md:p-10">
      {labelNode}
      <h1 className={`font-heading text-3xl font-semibold ${highlightKinds.size > 0 ? "mb-4" : "mb-8"}`}>{titre}</h1>
      <HighlightLegend kinds={highlightKinds} labels={highlightLabels} />
      {children}
    </div>
  );
}
