import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetUser = vi.fn();
const mockSelectMaybeSingle = vi.fn();
const mockAdminUpdate = vi.fn();
const mockUpdate = vi.fn();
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
    memberships: { update: mockUpdate },
  }),
}));

vi.mock("@/lib/i18n/server", () => ({
  getDictionary: async () => ({
    errors: {
      common: { unauthenticated: "unauthenticated" },
      whop: {
        noSubscriptionToManage: "no subscription to manage",
        resumeFailed: "resuming could not go through, try again or contact us",
      },
    },
  }),
}));

vi.mock("@/lib/observability/timing", () => ({ logStep: mockLogStep }));

const { POST } = await import("./route");

describe("POST /api/whop/resume-subscription", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reverses a pending cancellation and writes the result immediately", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSelectMaybeSingle.mockResolvedValue({ data: { whop_membership_id: "mem_123" } });
    mockUpdate.mockResolvedValue({
      cancel_at_period_end: false,
      current_period_end: "2026-03-01T00:00:00.000Z",
    });

    const res = await POST();
    const body = await res.json();

    expect(mockUpdate).toHaveBeenCalledWith({ id: "mem_123", cancel_at_period_end: false });
    expect(body).toEqual({
      ok: true,
      cancelAtPeriodEnd: false,
      currentPeriodEnd: "2026-03-01T00:00:00.000Z",
    });
    expect(mockAdminUpdate).toHaveBeenCalledWith({
      cancel_at_period_end: false,
      current_period_end: "2026-03-01T00:00:00.000Z",
      whop_cancel_sync_failed_at: null,
    });
  });

  it("never leaks the raw Whop error on failure", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSelectMaybeSingle.mockResolvedValue({ data: { whop_membership_id: "mem_123" } });
    mockUpdate.mockRejectedValue(new Error("409 Conflict: membership already fully cancelled"));

    const res = await POST();
    const body = await res.json();

    expect(res.status).toBe(502);
    expect(body.error).toBe("resuming could not go through, try again or contact us");
    expect(body.error).not.toMatch(/409|Conflict/i);
  });

  it("400s when there is no membership on file", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSelectMaybeSingle.mockResolvedValue({ data: null });

    const res = await POST();
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "no subscription to manage" });
  });
});
