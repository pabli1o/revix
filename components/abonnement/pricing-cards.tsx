"use client";

import { useState } from "react";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { IconCheck, IconMinus } from "@/components/ui/icons";
import { TIERS, TIER_ORDER, type SubscriptionTier } from "@/lib/subscription/constants";
import { useLocale } from "@/components/i18n/locale-provider";
import { formatEuros, formatNumber } from "@/lib/i18n/format";

/**
 * The 3 subscription offers, shown identically everywhere a user is asked
 * to pick one: the /abonnement page, the fiche-unlock popup, the
 * quiz/planning "fonctionnalité verrouillée" screens, and the trial's own
 * payment screen (components/onboarding/wizard.tsx's trialPaiement step).
 * Handles the checkout POST + redirect itself so every call site gets the
 * same behavior for free; `draftId` threads through for the
 * fiche-creation flow, where a subscription is started before the draft
 * has been saved.
 *
 * Responsive by the component's own rendered width (a `@container` query,
 * not a viewport breakpoint) rather than by screen size: stacked, full-
 * width cards below 1024px of available width, 3 columns at 1024px and
 * above (`@5xl` — Tailwind v4's container-query scale is its own, smaller
 * than the regular screen-breakpoint scale, where 1024px is `lg`; `5xl`
 * is the container-query name for 64rem/1024px). This matters because
 * this same component sits inside containers of very different widths —
 * a wide page section on /abonnement, but a deliberately narrow centered
 * card in the onboarding wizard — and a viewport-based breakpoint would
 * force 3 cramped columns into that narrow wizard card on any
 * sufficiently wide monitor, exactly the "serrées et illisibles" bug
 * this component is fixing.
 */
export function PricingCards({
  currentTier,
  draftId,
  resumeLocalDraft,
  onCheckoutError,
}: {
  /** Marks one card as the user's current plan (disabled, "Abonnement
   * actuel") instead of offering to subscribe to it again — used on
   * /abonnement and the feature-locked screens, never for a first-time
   * subscriber who has no tier yet. */
  currentTier?: SubscriptionTier | null;
  draftId?: string;
  /** The trial's own "teste avec ton propre cours" payment screen (see
   * wizard.tsx's trialPaiement step): the course the student added lives
   * in the browser's local IndexedDB draft (components/fiches/new/
   * local-draft.ts), not yet as a server-side fiche_drafts row (nothing's
   * been generated — there's no draftId to pass). Tells the checkout
   * route to send them back to /fiches/new?resume=1 instead, which
   * already knows how to load that exact draft (same mechanism an
   * anonymous visitor's course survives signup with). Mutually exclusive
   * with draftId. */
  resumeLocalDraft?: boolean;
  onCheckoutError?: (message: string) => void;
}) {
  const { t, locale } = useLocale();
  const [loadingTier, setLoadingTier] = useState<SubscriptionTier | null>(null);

  const badgeByTier: Partial<Record<SubscriptionTier, string>> = {
    tier1: t.abonnement.badgePopular,
    tier2: t.abonnement.badgeBestValue,
  };

  async function handleSelect(tier: SubscriptionTier) {
    setLoadingTier(tier);
    const res = await fetch("/api/whop/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tier, ...(draftId ? { draftId } : {}), ...(resumeLocalDraft ? { resumeLocalDraft: true } : {}) }),
    });
    const data = (await res.json()) as { url?: string; error?: string };
    if (data.url) {
      window.location.assign(data.url);
    } else {
      setLoadingTier(null);
      onCheckoutError?.(data.error ?? t.abonnement.checkoutError);
    }
  }

  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-5 @5xl:grid-cols-3">
        {TIER_ORDER.map((tierId) => {
          const tier = TIERS[tierId];
          const isCurrent = currentTier === tierId;
          // tier0 (the fiches-only entry plan) is deliberately the plain
          // option — the visual emphasis on the others is what's supposed to
          // make them read as the better deal.
          const highlighted = tierId !== "tier0";
          const badge = badgeByTier[tierId];

          return (
            <div
              key={tierId}
              className={clsx(
                "relative flex flex-col gap-5 rounded-2xl border-2 p-6 pt-8",
                highlighted
                  ? "border-accent bg-accent/5 shadow-[0_4px_24px_-8px_rgba(30,58,95,0.4)]"
                  : "border-border bg-bg-card",
              )}
            >
              {badge && (
                <span className="absolute -top-3.5 left-1/2 max-w-[calc(100%-2rem)] -translate-x-1/2 truncate rounded-full bg-accent px-4 py-1.5 text-xs font-bold whitespace-nowrap uppercase tracking-wide text-white">
                  {badge}
                </span>
              )}

              <div>
                <p className="font-heading text-xl font-bold text-text">
                  {t.abonnement.tierLabels[tierId] ?? tier.label}
                </p>
                <p className="mt-3 whitespace-nowrap font-heading text-4xl font-bold text-accent @sm:text-5xl">
                  {formatEuros(tier.priceEur, locale)}
                </p>
                <p className="mt-0.5 text-base text-text-muted">{t.abonnement.perMonth}</p>
                <p className="mt-4 font-mono text-base font-semibold text-text">
                  {formatNumber(tier.credits, locale)} {t.abonnement.creditsPerMonth}
                </p>
                <p className="mt-0.5 text-sm text-text-muted">
                  {t.abonnement.estimatedFiches(tier.estimatedFiches.min, tier.estimatedFiches.max)}
                </p>
              </div>

              <ul className="flex flex-col gap-3 text-base">
                <li className="flex items-center gap-2.5">
                  <IconCheck className="size-5 shrink-0 text-accent" />
                  <span className="text-text">{t.abonnement.featureFiches}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  {tier.features.quiz ? (
                    <IconCheck className="size-5 shrink-0 text-accent" />
                  ) : (
                    <IconMinus className="size-5 shrink-0 text-text-muted" />
                  )}
                  <span className={tier.features.quiz ? "text-text" : "text-text-muted"}>
                    {tier.features.quiz ? t.abonnement.featureQuizOn : t.abonnement.featureQuizOff}
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  {tier.features.planning ? (
                    <IconCheck className="size-5 shrink-0 text-accent" />
                  ) : (
                    <IconMinus className="size-5 shrink-0 text-text-muted" />
                  )}
                  <span className={tier.features.planning ? "text-text" : "text-text-muted"}>
                    {tier.features.planning ? t.abonnement.featurePlanningOn : t.abonnement.featurePlanningOff}
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  {tier.features.examen ? (
                    <IconCheck className="size-5 shrink-0 text-accent" />
                  ) : (
                    <IconMinus className="size-5 shrink-0 text-text-muted" />
                  )}
                  <span className={tier.features.examen ? "text-text" : "text-text-muted"}>
                    {tier.features.examen ? t.abonnement.featureExamenOn : t.abonnement.featureExamenOff}
                  </span>
                </li>
              </ul>

              <Button
                className="mt-auto h-[52px] w-full text-base"
                variant={highlighted ? "primary" : "secondary"}
                disabled={isCurrent || loadingTier !== null}
                onClick={() => handleSelect(tierId)}
              >
                {isCurrent ? t.abonnement.currentPlanButton : loadingTier === tierId ? t.abonnement.redirecting : t.abonnement.subscribeButton}
              </Button>
            </div>
          );
        })}
      </div>

      <p className="mt-4 text-sm text-text-muted">{t.abonnement.estimateDisclaimer}</p>
    </div>
  );
}
