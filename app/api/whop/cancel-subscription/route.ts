import { NextResponse } from "next/server";
import { WhopError } from "@whop/sdk";
import { getWhop } from "@/lib/whop/client";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDictionary } from "@/lib/i18n/server";
import { logStep } from "@/lib/observability/timing";

/**
 * Whop has no Stripe-Billing-Portal equivalent (no hosted self-service page
 * we can redirect to) — so unlike the old /api/stripe/portal, this cancels
 * the membership directly via the API instead of returning a URL.
 * cancel_at_period_end: true keeps access until the current period ends,
 * matching what canceling through a Stripe portal did.
 *
 * Writes cancel_at_period_end/current_period_end to our own subscriptions
 * row immediately from Whop's own response, rather than waiting on the
 * membership.cancel_at_period_end_changed webhook (app/api/whop/webhook) —
 * that webhook still runs as a fallback (a second device, or cancelling
 * directly on Whop's own site), but the student who just clicked this
 * button sees the correct "actif jusqu'au" state the instant the page
 * reloads, not whenever the webhook happens to land.
 */
export async function POST() {
  const supabase = await createClient();
  const t = await getDictionary();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: t.errors.common.unauthenticated }, { status: 401 });

  const { data: sub } = await supabase
    .from("subscriptions")
    .select("whop_membership_id, current_period_end")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!sub?.whop_membership_id) {
    return NextResponse.json({ error: t.errors.whop.noSubscriptionToManage }, { status: 400 });
  }

  const whop = getWhop();
  const admin = createAdminClient();

  try {
    const membership = await whop.memberships.cancel({
      id: sub.whop_membership_id,
      cancel_at_period_end: true,
    });
    await admin
      .from("subscriptions")
      .update({
        cancel_at_period_end: membership.cancel_at_period_end,
        current_period_end: membership.current_period_end,
        // Clears any earlier local-only fallback (see the catch branch
        // below) now that Whop itself has confirmed the cancellation.
        whop_cancel_sync_failed_at: null,
      })
      .eq("user_id", user.id);

    return NextResponse.json({
      ok: true,
      cancelAtPeriodEnd: membership.cancel_at_period_end,
      currentPeriodEnd: membership.current_period_end,
    });
  } catch (err) {
    // Never the raw Whop error shown to the student (wrong permissions on
    // the API key, a buy-now-pay-later membership Whop refuses to let the
    // buyer cancel, a network hiccup, ...) — just the translated generic
    // message (see errors.whop.cancellationFailed). The full detail (HTTP
    // status + Whop's own error body, never a key/secret — the SDK never
    // puts either in there) goes to a structured log line instead, so it
    // shows up in Vercel's function logs for us to diagnose without the
    // student ever seeing it.
    logStep(
      "whop-cancel-failed",
      JSON.stringify({
        userId: user.id,
        membershipId: sub.whop_membership_id,
        statusCode: err instanceof WhopError ? err.statusCode : undefined,
        whopErrorBody: err instanceof WhopError ? err.body : undefined,
        message: err instanceof Error ? err.message : String(err),
      }),
    );

    // Fallback: Whop never confirmed the cancellation, but the student
    // still gets exactly what they asked for on their own screen — access
    // continues, "actif jusqu'au <date>" — by recording the request
    // locally with the period end we already have on file. The row is
    // flagged (whop_cancel_sync_failed_at) so the actual Whop membership
    // can be found and cancelled by hand afterward; see migration 0020's
    // own comment for the query that lists every such row.
    try {
      await admin
        .from("subscriptions")
        .update({ cancel_at_period_end: true, whop_cancel_sync_failed_at: new Date().toISOString() })
        .eq("user_id", user.id);
    } catch (fallbackErr) {
      // Both Whop AND our own database rejected this request — nothing
      // left to fall back to, so this is the one case that still reaches
      // the student as a real error.
      logStep(
        "whop-cancel-fallback-write-failed",
        JSON.stringify({
          userId: user.id,
          membershipId: sub.whop_membership_id,
          message: fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr),
        }),
      );
      return NextResponse.json({ error: t.errors.whop.cancellationFailed }, { status: 502 });
    }

    logStep(
      "whop-cancel-manual-fallback",
      JSON.stringify({ userId: user.id, membershipId: sub.whop_membership_id }),
    );

    return NextResponse.json({ ok: true, cancelAtPeriodEnd: true, currentPeriodEnd: sub.current_period_end });
  }
}
