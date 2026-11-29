"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/components/i18n/locale-provider";
import { CancelSubscriptionModal } from "./cancel-subscription-modal";

export function BuyCreditButton({
  className,
  size,
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const { t } = useLocale();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    const res = await fetch("/api/whop/credit-checkout", { method: "POST" });
    const data = (await res.json()) as { url?: string; error?: string };
    if (data.url) {
      window.location.href = data.url;
    } else {
      setLoading(false);
      window.alert(data.error ?? t.abonnement.buyCreditError);
    }
  }

  return (
    <Button onClick={handleClick} disabled={loading} className={className} size={size}>
      {loading ? t.abonnement.redirecting : t.abonnement.addCreditsButton}
    </Button>
  );
}

/**
 * Whop has no hosted self-service billing portal to redirect to like
 * Stripe's — this calls the cancellation API directly instead, behind a
 * real confirmation modal (CancelSubscriptionModal) rather than a plain
 * window.confirm, since this needs to show the exact date access ends and
 * what stops working, not just a yes/no line.
 */
export function ManageSubscriptionButton({ periodEndLabel }: { periodEndLabel: string }) {
  const router = useRouter();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    setConfirming(true);
    setError(null);
    const res = await fetch("/api/whop/cancel-subscription", { method: "POST" });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    setConfirming(false);
    if (data.ok) {
      setOpen(false);
      router.refresh();
    } else {
      setError(data.error ?? t.abonnement.cancelError);
    }
  }

  return (
    <>
      {error && <p className="text-sm text-danger">{error}</p>}
      <Button onClick={() => setOpen(true)} variant="secondary">
        {t.abonnement.cancelButton}
      </Button>
      <CancelSubscriptionModal
        open={open}
        periodEndLabel={periodEndLabel}
        confirming={confirming}
        onConfirm={handleConfirm}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

/** Reverses a pending "Résilier" — shown instead of ManageSubscriptionButton
 * while cancelAtPeriodEnd is true and the period hasn't ended yet (see
 * app/(app)/abonnement/page.tsx). No confirmation needed: resuming only
 * restores what was there before, nothing to warn about. */
export function ResumeSubscriptionButton() {
  const router = useRouter();
  const { t } = useLocale();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/whop/resume-subscription", { method: "POST" });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    setLoading(false);
    if (data.ok) {
      router.refresh();
    } else {
      setError(data.error ?? t.abonnement.resumeError);
    }
  }

  return (
    <>
      {error && <p className="text-sm text-danger">{error}</p>}
      <Button onClick={handleClick} disabled={loading}>
        {loading ? t.abonnement.resuming : t.abonnement.resumeButton}
      </Button>
    </>
  );
}
