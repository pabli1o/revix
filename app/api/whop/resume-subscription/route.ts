import { NextResponse } from "next/server";
import { getWhop } from "@/lib/whop/client";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDictionary } from "@/lib/i18n/server";
import { logStep } from "@/lib/observability/timing";

/**
 * Reverses a pending "Résilier" (cancel_at_period_end: true -> false) —
 * the membership keeps renewing as before, nothing else changes. Mirrors
 * cancel-subscription/route.ts: writes the result to our own subscriptions
 * row immediately from Whop's own response, with
 * membership.cancel_at_period_end_changed (app/api/whop/webhook) as the
 * fallback for a second device or a change made directly on Whop's site.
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
    const membership = await whop.memberships.update({
      id: sub.whop_membership_id,
      cancel_at_period_end: false,
    });
    cancelAtPeriodEnd = membership.cancel_at_period_end;
    currentPeriodEnd = membership.current_period_end;
  } catch (err) {
    logStep(`whop-resume:${user.id}`, `membership ${sub.whop_membership_id} resume failed: ${String(err)}`);
    return NextResponse.json({ error: t.errors.whop.resumeFailed }, { status: 502 });
  }

  const admin = createAdminClient();
  await admin
    .from("subscriptions")
    .update({
      cancel_at_period_end: cancelAtPeriodEnd,
      current_period_end: currentPeriodEnd,
      // Resuming reverses any earlier local-only cancellation fallback too
      // (see cancel-subscription/route.ts) — nothing left to follow up on
      // by hand in Whop once the student un-cancels.
      whop_cancel_sync_failed_at: null,
    })
    .eq("user_id", user.id);

  return NextResponse.json({ ok: true, cancelAtPeriodEnd, currentPeriodEnd });
}
