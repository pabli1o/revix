"use client";

import { useEffect, useRef } from "react";

/** How long after releasing a drag the autoscroll waits before resuming
 * (per the brief: "reprend tout seul 2 secondes après qu'il a relâché"). */
const RESUME_DELAY_MS = 2000;

function MarqueeRow({
  phrases,
  speedPxPerSec,
  startOffsetFraction = 0,
}: {
  phrases: string[];
  speedPxPerSec: number;
  /** Shifts this row's starting position relative to its own loop length
   * (0–1) — gives the second row a visually offset, staggered look
   * instead of lining up card-for-card with the first row. */
  startOffsetFraction?: number;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const firstSetRef = useRef<HTMLDivElement>(null);

  // Plain mutable refs, not state: every value here changes every frame
  // or on every pointer move, and none of it needs to trigger a re-render
  // — the DOM is updated directly via trackRef.style.transform
  // (transform-only, so this never triggers layout) for a true 60fps feel
  // on a phone instead of fighting React's render cycle.
  const offsetRef = useRef(0);
  const singleSetWidthRef = useRef(0);
  const draggingRef = useRef(false);
  const pausedRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartOffsetRef = useRef(0);
  const resumeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  function applyTransform() {
    if (trackRef.current) trackRef.current.style.transform = `translate3d(${-offsetRef.current}px, 0, 0)`;
  }

  function wrapOffset() {
    const w = singleSetWidthRef.current;
    if (w <= 0) return;
    offsetRef.current = ((offsetRef.current % w) + w) % w;
  }

  useEffect(() => {
    function measure() {
      const w = firstSetRef.current?.scrollWidth ?? 0;
      const wasUnmeasured = singleSetWidthRef.current === 0;
      singleSetWidthRef.current = w;
      if (wasUnmeasured && w > 0) {
        offsetRef.current = startOffsetFraction * w;
        applyTransform();
      }
    }
    measure();
    const ro = new ResizeObserver(measure);
    if (firstSetRef.current) ro.observe(firstSetRef.current);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Reduced motion: no autoscroll loop at all — dragging (below) still
    // works, which is exactly the "manual horizontal scroll only" fallback
    // the brief asks for, with no extra branching needed.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    function tick(ts: number) {
      if (lastTsRef.current == null) lastTsRef.current = ts;
      const dtSeconds = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;
      if (!draggingRef.current && !pausedRef.current) {
        offsetRef.current += speedPxPerSec * dtSeconds;
        wrapOffset();
        applyTransform();
      }
      rafRef.current = requestAnimationFrame(tick);
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
    };
  }, [speedPxPerSec]);

  function clearResumeTimeout() {
    if (resumeTimeoutRef.current) {
      clearTimeout(resumeTimeoutRef.current);
      resumeTimeoutRef.current = null;
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    draggingRef.current = true;
    pausedRef.current = true;
    clearResumeTimeout();
    dragStartXRef.current = e.clientX;
    dragStartOffsetRef.current = offsetRef.current;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    offsetRef.current = dragStartOffsetRef.current - (e.clientX - dragStartXRef.current);
    wrapOffset();
    applyTransform();
  }

  function handlePointerUp() {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    clearResumeTimeout();
    resumeTimeoutRef.current = setTimeout(() => {
      pausedRef.current = false;
    }, RESUME_DELAY_MS);
  }

  useEffect(() => () => clearResumeTimeout(), []);

  return (
    <div
      className="touch-pan-y cursor-grab select-none overflow-hidden active:cursor-grabbing"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Duplicated once so the loop never shows a gap: as the track
         scrolls past the first set, the second (identical, aria-hidden)
         set is already in view to take over seamlessly. */}
      <div ref={trackRef} className="flex w-max gap-4 will-change-transform">
        <div ref={firstSetRef} className="flex shrink-0 gap-4">
          {phrases.map((phrase, i) => (
            <PainCard key={`a-${i}`} phrase={phrase} />
          ))}
        </div>
        <div className="flex shrink-0 gap-4" aria-hidden>
          {phrases.map((phrase, i) => (
            <PainCard key={`b-${i}`} phrase={phrase} />
          ))}
        </div>
      </div>
    </div>
  );
}

function PainCard({ phrase }: { phrase: string }) {
  return (
    <div className="flex w-[260px] shrink-0 items-center rounded-2xl border border-border bg-bg-card p-5 sm:w-[300px]">
      <p className="text-base font-semibold leading-snug sm:text-lg">{phrase}</p>
    </div>
  );
}

/**
 * The "Tu te reconnais ?" section's auto-scrolling card wall (see the
 * brief) — replaces the old single vertical stack of large cards with 2
 * infinite-loop rows that scroll right-to-left on their own, a bit
 * slower/offset on the second row, and can be dragged with a finger or
 * the mouse (autoscroll pauses while dragging, resumes 2s after
 * release). `overflow-hidden` on each row (and no horizontal padding
 * breaking out of the section) keeps the scrolling strictly inside this
 * block — it never widens the page itself.
 */
export function PainPointsMarquee({ phrases }: { phrases: string[] }) {
  const row1 = phrases.filter((_, i) => i % 2 === 0);
  const row2 = phrases.filter((_, i) => i % 2 === 1);

  return (
    <div className="flex flex-col gap-4">
      <MarqueeRow phrases={row1} speedPxPerSec={26} />
      <MarqueeRow phrases={row2} speedPxPerSec={20} startOffsetFraction={0.35} />
    </div>
  );
}
