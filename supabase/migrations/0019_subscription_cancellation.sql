-- Tracks a pending Whop cancel-at-period-end locally, so the app's own
-- UI/state is correct immediately after the student clicks "Résilier"
-- (see app/api/whop/cancel-subscription/route.ts) even if Whop's
-- membership.cancel_at_period_end_changed webhook lands a moment later
-- (app/api/whop/webhook/route.ts) — mirrors how current_period_end
-- already works for the same reason.
--
-- Safe to re-run: `add column if not exists` and `not null default
-- false` give every existing row (always an active, non-cancelling
-- subscription until today) the correct starting value with no backfill
-- needed.
alter table public.subscriptions
  add column if not exists cancel_at_period_end boolean not null default false;
