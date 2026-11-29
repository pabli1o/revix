import { NextResponse } from "next/server";
import { unwrapWebhook, WebhookVerificationError } from "@whop/sdk/helpers";
import type { Whop } from "@whop/sdk";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SubscriptionStatus } from "@/lib/supabase/database.types";
import { EXTRA_CREDIT_BUDGET_USD, isSubscriptionTier } from "@/lib/subscription/constants";
import { getWhop, whopEnv } from "@/lib/whop/client";
import { logStep } from "@/lib/observability/timing";

/** Fern (Whop's SDK generator) emits no discriminated union of webhook
 * payloads — unwrapWebhook returns the raw parsed body untyped (see its
 * own doc comment in @whop/sdk/helpers). This is the shape every Whop
 * webhook delivery shares; `data` is narrowed per `type` below using the
 * specific payload types Whop.PostMembershipActivatedPayload etc. do
 * export (each just `{ ...envelope fields, data: Whop.Membership |
 * Whop.Payment, type: "<literal>" }`). */
interface WhopWebhookEnvelope {
  id: string;
  type: string;
  timestamp: string;
  data: unknown;
}

function mapMembershipStatus(status: Whop.MembershipStatus): SubscriptionStatus {
  switch (status) {
    case "active":
    case "trialing":
    case "completed":
    case "canceling":
      return "active";
    case "past_due":
      return "past_due";
    case "canceled":
    case "expired":
      return "canceled";
    default:
      return "inactive";
  }
}

/** membership.activated: (re)links the account's row to this membership,
 * records which tier it's for (from the checkout's own
 * metadata — see app/api/whop/checkout/route.ts), and refreshes
 * status/period end. Deliberately does NOT touch ai_cost_usd_period —
 * Supabase's upsert only updates the columns listed here, so the existing
 * usage counter (0 on a genuinely new row, whatever it already was on a
 * status refresh) is left alone; resetting it on an actual renewal is
 * payment.succeeded's job below, which — unlike Membership — carries a
 * billing_reason.
 *
 * Only ever called for a subscription plan's membership — an
 * "ai_credit_topup" one is routed to grantAiCredit instead (see the
 * membership.activated case below) precisely so this never overwrites the
 * subscription's own whop_membership_id with a one-time purchase's.
 *
 * Also the handler for membership.cancel_at_period_end_changed (see the
 * switch below) — that event carries the exact same full Whop.Membership
 * shape, so this one function keeps both in sync with whatever Whop's
 * current view of the membership is, cancel_at_period_end included. This
 * is a fallback for that field: app/api/whop/cancel-subscription and
 * resume-subscription already write it immediately from the Whop API's
 * own response, so the student's own screen is correct right away — this
 * just means a *second* device, or a cancellation made directly on
 * Whop's own site, still lands here correctly once the webhook arrives. */
async function upsertFromMembership(membership: Whop.Membership, tag: string) {
  const metadata = membership.metadata as Record<string, unknown> | null;
  const userId = metadata?.userId as string | undefined;
  if (!userId) return;

  const tier = isSubscriptionTier(metadata?.tier) ? metadata.tier : null;
  if (!tier) {
    logStep(tag, `membership ${membership.id} has no valid metadata.tier — metadata=${JSON.stringify(metadata)}`);
  }

  const admin = createAdminClient();
  await admin.from("subscriptions").upsert(
    {
      user_id: userId,
      whop_user_id: membership.user_id,
      whop_membership_id: membership.id,
      status: mapMembershipStatus(membership.status),
      tier,
      current_period_end: membership.current_period_end,
      cancel_at_period_end: membership.cancel_at_period_end,
    },
    { onConflict: "user_id" },
  );
}

/** membership.deactivated: matched by whop_membership_id rather than
 * metadata.userId — mirrors matching the old Stripe webhook did by
 * stripe_customer_id, so this still works even if metadata were ever
 * absent on a later event for the same membership. */
async function deactivateMembership(membership: Whop.Membership) {
  const admin = createAdminClient();
  await admin.from("subscriptions").update({ status: "canceled" }).eq("whop_membership_id", membership.id);
}

/** Grants the one-time credit top-up for a completed "ai_credit_topup"
 * purchase. Idempotent against Whop's at-least-once webhook delivery: the
 * insert into ai_credit_topups has `idempotencyKey` (a Payment or a
 * Membership id — see the two call sites) as its primary key, so a
 * redelivered event for the same purchase fails the insert and the credit
 * is skipped rather than granted twice. A one-time plan's checkout fires
 * "membership.activated" rather than "payment.succeeded" (confirmed via
 * Whop's own delivery logs — unlike the recurring subscription plans, which
 * fire payment.succeeded on every cycle), and each such purchase gets its
 * own fresh Membership, so membership.id is just as safe a dedup key here
 * as payment.id is on the subscription side. */
async function grantAiCredit(idempotencyKey: string, userId: string) {
  const admin = createAdminClient();
  const { error } = await admin
    .from("ai_credit_topups")
    .insert({ payment_id: idempotencyKey, user_id: userId, amount_usd: EXTRA_CREDIT_BUDGET_USD });
  if (error) {
    // 23505 = unique_violation on payment_id: already recorded (duplicate
    // webhook delivery) — no-op. Any other error is a real failure; throw
    // so the route returns non-200 and Whop retries the webhook rather
    // than silently losing the credit the user just paid for.
    if (error.code === "23505") return;
    throw new Error(error.message);
  }

  await admin.rpc("increment_ai_credit", { p_user_id: userId, p_amount: EXTRA_CREDIT_BUDGET_USD });
}

/**
 * A Payment's metadata should already carry `userId`/`type` — Whop copies
 * the checkout configuration's metadata onto the resulting payment (and
 * membership) automatically. But that's unverified for every case, so if
 * it ever comes back empty, fall back to fetching the checkout
 * configuration itself by `checkout_configuration_id` and reading its
 * metadata directly, since that's the one place we know for certain we set
 * it. Logged either way so a real failure here shows up in Vercel's logs
 * instead of as a silent no-op.
 */
async function resolvePaymentMetadata(
  payment: Whop.Payment,
  tag: string,
): Promise<{ userId?: string; type?: string }> {
  const direct = payment.metadata as Record<string, unknown> | null;
  if (direct?.userId) {
    return { userId: direct.userId as string, type: direct.type as string | undefined };
  }

  logStep(
    tag,
    `payment ${payment.id} has no metadata.userId directly — metadata=${JSON.stringify(direct)}, ` +
      `checkout_configuration_id=${payment.checkout_configuration_id}`,
  );

  if (!payment.checkout_configuration_id) return {};

  try {
    const whop = getWhop();
    const config = await whop.checkoutConfigurations.retrieve({
      id: payment.checkout_configuration_id,
    });
    const fallback = config.metadata as Record<string, unknown> | null;
    logStep(tag, `fallback via checkout_configuration ${config.id} — metadata=${JSON.stringify(fallback)}`);
    return { userId: fallback?.userId as string | undefined, type: fallback?.type as string | undefined };
  } catch (err) {
    logStep(
      tag,
      `checkout_configuration retrieve failed for ${payment.checkout_configuration_id} — ` +
        `${err instanceof Error ? err.message : String(err)}`,
    );
    return {};
  }
}

/** Resets the monthly usage budget and any extra credit purchased last
 * period (it never rolls over) — called only for a genuine renewal charge
 * (billing_reason "subscription_cycle"), never the first payment on a
 * brand-new membership (already 0 by column default) and never a credit
 * top-up (a separate, non-recurring plan). */
async function resetUsageOnRenewal(userId: string) {
  const admin = createAdminClient();
  await admin
    .from("subscriptions")
    .update({ ai_cost_usd_period: 0, extra_credit_usd_period: 0 })
    .eq("user_id", userId);
}

export async function POST(request: Request) {
  // Verifies against whichever secret matches the current WHOP_SANDBOX
  // toggle — a sandbox-signed event fails verification while
  // WHOP_SANDBOX=false, and a production one fails while it's true. That's
  // intentional: sandbox and production are tested serially (flip the
  // flag, don't run both at once), matching how getWhop()/whopEnv() switch
  // every other credential the same way — see lib/whop/client.ts.
  const secret = whopEnv("WHOP_WEBHOOK_SECRET");
  const headers = Object.fromEntries(request.headers.entries());
  const body = await request.text();

  let event: WhopWebhookEnvelope;
  try {
    event = unwrapWebhook<WhopWebhookEnvelope>(body, { headers, key: secret });
  } catch (err) {
    if (err instanceof WebhookVerificationError) {
      return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
    }
    return NextResponse.json({ error: "Signature manquante" }, { status: 400 });
  }

  // Logged unconditionally — the fastest way to answer "did Whop even send
  // this event" from Vercel's logs alone, instead of guessing from the
  // dashboard.
  const tag = `whop-webhook:${event.id}`;
  logStep(tag, `received ${event.type}`);

  switch (event.type) {
    case "membership.activated": {
      const membership = event.data as Whop.Membership;
      const metadata = membership.metadata as Record<string, unknown> | null;

      if (metadata?.type === "ai_credit_topup") {
        const userId = metadata.userId as string | undefined;
        if (!userId) {
          logStep(tag, `ai_credit_topup membership ${membership.id} has no metadata.userId — skipping`);
          break;
        }
        await grantAiCredit(membership.id, userId);
        logStep(tag, `credit granted to user ${userId} for membership ${membership.id} (one-time plan)`);
      } else {
        await upsertFromMembership(membership, tag);
      }
      break;
    }

    case "membership.deactivated": {
      await deactivateMembership(event.data as Whop.Membership);
      break;
    }

    // Fires whenever cancel_at_period_end toggles either way — both a
    // "Résilier" (true) and a "Reprendre mon abonnement" (false), whether
    // done through this app or directly on Whop's own site. Never changes
    // `status`, so access is never cut here: only membership.deactivated
    // (above) does that, and only once the paid period actually ends.
    case "membership.cancel_at_period_end_changed": {
      const membership = event.data as Whop.Membership;
      const metadata = membership.metadata as Record<string, unknown> | null;
      if (metadata?.type !== "ai_credit_topup") {
        await upsertFromMembership(membership, tag);
      }
      break;
    }

    case "payment.succeeded": {
      const payment = event.data as Whop.Payment;
      const { userId, type } = await resolvePaymentMetadata(payment, tag);
      if (!userId) {
        logStep(tag, `payment ${payment.id} has no resolvable metadata.userId — skipping`);
        break;
      }

      if (type === "ai_credit_topup") {
        // Not observed in practice for the one-time plan (see
        // grantAiCredit's doc comment) — kept as a fallback in case Whop
        // ever does fire payment.succeeded here too, keyed by payment.id
        // rather than membership.id so it can't collide with the credit
        // already granted from membership.activated above.
        await grantAiCredit(payment.id, userId);
        logStep(tag, `credit granted to user ${userId} for payment ${payment.id}`);
      } else if (payment.billing_reason === "subscription_cycle") {
        await resetUsageOnRenewal(userId);
        logStep(tag, `usage reset for user ${userId} (renewal payment ${payment.id})`);
      }
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
