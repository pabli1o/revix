import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * Exercises the actual route handler (not a reimplementation of its
 * logic) with Whop and Supabase mocked at the module boundary — the
 * closest this can get to a real end-to-end cancellation without live
 * Whop credentials (see the session's final report for exactly what this
 * does NOT cover: the real Whop API, the real webhook delivery, and the
 * configured API key's actual permissions).
 */

const mockGetUser = vi.fn();
const mockSelectMaybeSingle = vi.fn();
const mockAdminUpdate = vi.fn();
const mockCancel = vi.fn();
const mockLogStep = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: mockGetUser },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: mockSelectMaybeSingle,
        }),
      }),
    }),
  }),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => ({
      update: (patch: Record<string, unknown>) => ({
        eq: async () => {
          mockAdminUpdate(patch);
          return { error: null };
        },
      }),
    }),
  }),
}));

vi.mock("@/lib/whop/client", () => ({
  getWhop: () => ({
    memberships: { cancel: mockCancel },
  }),
}));

vi.mock("@/lib/i18n/server", () => ({
  getDictionary: async () => ({
    errors: {
      common: { unauthenticated: "unauthenticated" },
      whop: {
        noSubscriptionToManage: "no subscription to manage",
        cancellationFailed: "the cancellation could not go through, try again or contact us",
      },
    },
  }),
}));

vi.mock("@/lib/observability/timing", () => ({ logStep: mockLogStep }));

const { POST } = await import("./route");

describe("POST /api/whop/cancel-subscription", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("401s when there is no authenticated user", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    const res = await POST();
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "unauthenticated" });
  });

  it("400s with a friendly message when the account has no membership on file", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSelectMaybeSingle.mockResolvedValue({ data: null });

    const res = await POST();
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "no subscription to manage" });
    expect(mockCancel).not.toHaveBeenCalled();
  });

  it("cancels at period end and writes the result to the subscriptions row immediately", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSelectMaybeSingle.mockResolvedValue({ data: { whop_membership_id: "mem_123" } });
    mockCancel.mockResolvedValue({
      cancel_at_period_end: true,
      current_period_end: "2026-03-01T00:00:00.000Z",
    });

    const res = await POST();
    const body = await res.json();

    expect(mockCancel).toHaveBeenCalledWith({ id: "mem_123", cancel_at_period_end: true });
    expect(body).toEqual({
      ok: true,
      cancelAtPeriodEnd: true,
      currentPeriodEnd: "2026-03-01T00:00:00.000Z",
    });
    // The DB write happens from Whop's own response, not from waiting on
    // the membership.cancel_at_period_end_changed webhook — this is what
    // keeps the page's "actif jusqu'au" state correct the instant it
    // reloads, per the brief.
    expect(mockAdminUpdate).toHaveBeenCalledWith({
      cancel_at_period_end: true,
      current_period_end: "2026-03-01T00:00:00.000Z",
    });
  });

  it("never leaks the raw Whop error — returns the translated message instead", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSelectMaybeSingle.mockResolvedValue({ data: { whop_membership_id: "mem_123" } });
    mockCancel.mockRejectedValue(new Error("403 Forbidden: API key missing membership:update scope"));

    const res = await POST();
    const body = await res.json();

    expect(res.status).toBe(502);
    expect(body.error).toBe("the cancellation could not go through, try again or contact us");
    expect(body.error).not.toMatch(/403|Forbidden|scope/i);
    expect(mockAdminUpdate).not.toHaveBeenCalled();
    expect(mockLogStep).toHaveBeenCalled();
  });
});
