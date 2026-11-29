import { NextResponse } from "next/server";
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
    .select("whop_membership_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!sub?.whop_membership_id) {
    return NextResponse.json({ error: t.errors.whop.noSubscriptionToManage }, { status: 400 });
  }

  const whop = getWhop();
  let cancelAtPeriodEnd: boolean;
  let currentPeriodEnd: string | null;
  try {
    const membership = await whop.memberships.cancel({
      id: sub.whop_membership_id,
      cancel_at_period_end: true,
    });
    cancelAtPeriodEnd = membership.cancel_at_period_end;
    currentPeriodEnd = membership.current_period_end;
  } catch (err) {
    // Never the raw Whop error (wrong permissions on the API key, a
    // buy-now-pay-later membership Whop refuses to let the buyer cancel,
    // a network hiccup, ...) — logged for us, a translated generic
    // message for the student (see errors.whop.cancellationFailed).
    logStep(`whop-cancel:${user.id}`, `membership ${sub.whop_membership_id} cancel failed: ${String(err)}`);
    return NextResponse.json({ error: t.errors.whop.cancellationFailed }, { status: 502 });
  }

  const admin = createAdminClient();
  await admin
    .from("subscriptions")
    .update({ cancel_at_period_end: cancelAtPeriodEnd, current_period_end: currentPeriodEnd })
    .eq("user_id", user.id);

  return NextResponse.json({ ok: true, cancelAtPeriodEnd, currentPeriodEnd });
}
