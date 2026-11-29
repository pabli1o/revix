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
let adminUpdateShouldThrow = false;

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
          if (adminUpdateShouldThrow) throw new Error("db unreachable");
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

vi.mock("@whop/sdk", () => ({
  WhopError: class WhopError extends Error {
    statusCode?: number;
    body?: unknown;
    constructor({ message, statusCode, body }: { message?: string; statusCode?: number; body?: unknown }) {
      super(message);
      this.statusCode = statusCode;
      this.body = body;
    }
  },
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
const { WhopError } = await import("@whop/sdk");

describe("POST /api/whop/cancel-subscription", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    adminUpdateShouldThrow = false;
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
    mockSelectMaybeSingle.mockResolvedValue({
      data: { whop_membership_id: "mem_123", current_period_end: "2026-02-01T00:00:00.000Z" },
    });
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
    // reloads, per the brief. whop_cancel_sync_failed_at is cleared in
    // case an earlier attempt had fallen back locally.
    expect(mockAdminUpdate).toHaveBeenCalledWith({
      cancel_at_period_end: true,
      current_period_end: "2026-03-01T00:00:00.000Z",
      whop_cancel_sync_failed_at: null,
    });
  });

  it("never leaks the raw Whop error, logs it structured instead, and still tells the student it's cancelled", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSelectMaybeSingle.mockResolvedValue({
      data: { whop_membership_id: "mem_123", current_period_end: "2026-02-01T00:00:00.000Z" },
    });
    mockCancel.mockRejectedValue(
      new WhopError({
        message: "Forbidden",
        statusCode: 403,
        body: { error: "missing permission membership:cancel" },
      }),
    );

    const res = await POST();
    const body = await res.json();

    // Falls back to a local-only cancellation (per the brief) rather than
    // surfacing an error — the student sees the same "actif jusqu'au"
    // result as a real Whop-confirmed cancellation.
    expect(res.status).toBe(200);
    expect(body).toEqual({ ok: true, cancelAtPeriodEnd: true, currentPeriodEnd: "2026-02-01T00:00:00.000Z" });

    // Flags the row for manual follow-up in the Whop dashboard.
    expect(mockAdminUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ cancel_at_period_end: true, whop_cancel_sync_failed_at: expect.any(String) }),
    );

    // The structured failure log carries the HTTP status and Whop's error
    // body, with no key or secret anywhere in it — never shown to the
    // student (the response body above never mentions it either).
    const failureLogCall = mockLogStep.mock.calls.find(([tag]) => tag === "whop-cancel-failed");
    expect(failureLogCall).toBeDefined();
    const loggedPayload = JSON.parse(failureLogCall![1] as string);
    expect(loggedPayload).toMatchObject({
      userId: "user-1",
      membershipId: "mem_123",
      statusCode: 403,
      whopErrorBody: { error: "missing permission membership:cancel" },
    });
    expect(failureLogCall![1]).not.toMatch(/WHOP_API_KEY|Bearer |sk_|whsec_/i);
  });

  it("falls through to a real error only if the local fallback write itself also fails", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSelectMaybeSingle.mockResolvedValue({
      data: { whop_membership_id: "mem_123", current_period_end: "2026-02-01T00:00:00.000Z" },
    });
    mockCancel.mockRejectedValue(new Error("network timeout"));
    adminUpdateShouldThrow = true;

    const res = await POST();
    const body = await res.json();

    expect(res.status).toBe(502);
    expect(body.error).toBe("the cancellation could not go through, try again or contact us");
    expect(body.error).not.toMatch(/timeout|network/i);
  });
});
