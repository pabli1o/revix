"use client";

import { Button } from "@/components/ui/button";
import { useLocale } from "@/components/i18n/locale-provider";

/**
 * A real confirmation modal (not window.confirm) for "Résilier" — same
 * fixed-overlay pattern as components/planning/settings-modal.tsx. States
 * clearly that access continues until the current period ends and names
 * exactly what stops working after that, so a student never cancels
 * thinking it's immediate (or stays subscribed thinking it already
 * cancelled when it didn't).
 */
export function CancelSubscriptionModal({
  open,
  periodEndLabel,
  confirming,
  onConfirm,
  onClose,
}: {
  open: boolean;
  /** Already locale-formatted (see formatDate in the caller). */
  periodEndLabel: string;
  confirming: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-border bg-bg-card p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-subscription-title"
      >
        <h2 id="cancel-subscription-title" className="font-heading text-xl font-semibold">
          {t.abonnement.cancelModal.title}
        </h2>
        <p className="mt-3 text-sm text-text-muted">{t.abonnement.cancelModal.body(periodEndLabel)}</p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
          <Button variant="danger" className="flex-1" onClick={onConfirm} disabled={confirming}>
            {confirming ? t.abonnement.cancelling : t.abonnement.cancelModal.confirm}
          </Button>
          <Button variant="secondary" className="flex-1" onClick={onClose} disabled={confirming}>
            {t.abonnement.cancelModal.back}
          </Button>
        </div>
      </div>
    </div>
  );
}
