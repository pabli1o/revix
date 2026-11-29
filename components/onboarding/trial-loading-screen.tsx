"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { FicheLoader } from "@/components/ui/fiche-loader";
import { FloatingNextButton, FLOATING_CONTENT_BOTTOM_PADDING } from "./floating-next-button";

/** Exactly 15s, per the brief, split evenly across the 3 honest phases. */
const TOTAL_DURATION_MS = 15_000;
const PHASE_COUNT = 3;
const PHASE_DURATION_MS = TOTAL_DURATION_MS / PHASE_COUNT;

/**
 * The trial's "creation" screen (see wizard.tsx's "trialAnalyzing" step) —
 * deliberately the SAME visual identity as a real fiche's own generating
 * screen (components/fiches/new/creation-flow.tsx's "generating" step:
 * FicheLoader's swaying cards inside a Card), not the generic spinner
 * AnalyzingScreen uses elsewhere — the brief is explicit that this must
 * read as "the same loading screen", not a different one that merely
 * looks similar. Cycles through the 3 honest phase labels (what Reviix
 * actually does with a course) with a visible 15s progress bar — never
 * claims a live generation just happened.
 */
export function TrialLoadingScreen({
  labelText,
  phases,
  nextLabel,
  onDone,
}: {
  labelText: string;
  /** Exactly the 3 honest phases, in order. */
  phases: [string, string, string];
  nextLabel: string;
  onDone: () => void;
}) {
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [barFilled, setBarFilled] = useState(false);

  useEffect(() => {
    const timers: number[] = [];
    for (let i = 1; i < PHASE_COUNT; i++) {
      timers.push(window.setTimeout(() => setPhaseIndex(i), i * PHASE_DURATION_MS));
    }
    timers.push(window.setTimeout(onDone, TOTAL_DURATION_MS));
    // Triggered on the next frame (not synchronously) so the browser
    // paints the bar at 0% first — a transition started and committed in
    // the same frame wouldn't visibly animate.
    const raf = requestAnimationFrame(() => setBarFilled(true));
    return () => {
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
    };
    // Mount-once: a fresh instance is exactly one 15s run (wizard.tsx
    // keys/remounts it per run, same pattern as AnalyzingScreen).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={FLOATING_CONTENT_BOTTOM_PADDING}>
      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">{labelText}</p>

      <Card className="mt-6">
        <div className="flex flex-col items-center gap-5 py-16 text-center">
          <FicheLoader />
          <p className="font-heading text-lg font-semibold">{phases[phaseIndex]}</p>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-elevated">
          <div
            className="h-full rounded-full bg-accent transition-[width] ease-linear"
            style={{ width: barFilled ? "100%" : "0%", transitionDuration: `${TOTAL_DURATION_MS}ms` }}
          />
        </div>
      </Card>

      {/* Same fixed spot as every other trial screen's Suivant, even
         though it stays disabled throughout — onDone above advances
         automatically once the 15s are up. */}
      <FloatingNextButton onClick={() => {}} disabled label={nextLabel} />
    </div>
  );
}
