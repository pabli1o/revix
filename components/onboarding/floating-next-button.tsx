import { Button } from "@/components/ui/button";

/**
 * The one fixed "Continuer"/"Suivant" button used across the whole
 * onboarding flow (qualification questions, moyenne screens, result, and
 * every trial screen) — same position everywhere, so the student always
 * taps in the same spot regardless of how much content a given screen
 * has above it. Disabled (not hidden) until that screen's own action is
 * done. The onboarding wizard itself renders full-screen with no app
 * shell sidebar, so this is centered edge to edge rather than mirroring
 * FloatingBottomBar's `md:left-64` (that one assumes the authed app's
 * fixed sidebar, which doesn't exist here).
 */
export function FloatingNextButton({
  onClick,
  disabled,
  label,
}: {
  onClick: () => void;
  disabled: boolean;
  label: string;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30">
      <div className="relative mx-auto max-w-lg px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-full h-10 bg-gradient-to-t from-bg to-transparent"
        />
        <Button size="lg" className="w-full" onClick={onClick} disabled={disabled}>
          {label}
        </Button>
      </div>
    </div>
  );
}

/** Bottom padding every onboarding screen's own scrollable content needs
 * so the fixed button above never covers its last line — a plain
 * Tailwind class rather than a wrapper component, since each screen's
 * root element differs slightly (some need flex-1, some don't). */
export const FLOATING_CONTENT_BOTTOM_PADDING = "pb-24";
