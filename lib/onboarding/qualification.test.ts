import { describe, expect, it } from "vitest";
import {
  isValidBlocages,
  isValidMethodeRevision,
  isValidProchainExamen,
  isValidFrequenceRevision,
  isValidDifficulteRevision,
  isValidMethodeActuelle,
  isValidDelaiExamen,
  isValidLieuRevision,
  isValidTrialCourseId,
  isValidTrialStep,
  isValidTrialExamenDate,
} from "./qualification";

describe("isValidBlocages", () => {
  it("accepts a non-empty array of known options", () => {
    expect(isValidBlocages(["procrastination", "temps"])).toBe(true);
  });

  it("rejects an empty array", () => {
    expect(isValidBlocages([])).toBe(false);
  });

  it("rejects an unknown option", () => {
    expect(isValidBlocages(["procrastination", "paresse"])).toBe(false);
  });

  it("rejects non-array values", () => {
    expect(isValidBlocages("procrastination")).toBe(false);
    expect(isValidBlocages(null)).toBe(false);
    expect(isValidBlocages(undefined)).toBe(false);
  });
});

describe("isValidMethodeRevision", () => {
  it("accepts a known option", () => {
    expect(isValidMethodeRevision("fiches_maison")).toBe(true);
  });

  it("rejects an unknown or non-string value", () => {
    expect(isValidMethodeRevision("autre")).toBe(false);
    expect(isValidMethodeRevision(42)).toBe(false);
  });
});

describe("isValidProchainExamen", () => {
  it("accepts a known option", () => {
    expect(isValidProchainExamen("dans_2_3_mois")).toBe(true);
  });

  it("rejects an unknown or non-string value", () => {
    expect(isValidProchainExamen("jamais")).toBe(false);
    expect(isValidProchainExamen(null)).toBe(false);
  });
});

describe("isValidFrequenceRevision", () => {
  it("accepts a known option", () => {
    expect(isValidFrequenceRevision("regulierement_semaine")).toBe(true);
  });

  it("rejects an unknown or non-string value", () => {
    expect(isValidFrequenceRevision("jamais")).toBe(false);
    expect(isValidFrequenceRevision(null)).toBe(false);
  });
});

describe("isValidDifficulteRevision", () => {
  it("accepts a known option", () => {
    expect(isValidDifficulteRevision("oublie_vite")).toBe(true);
  });

  it("rejects an unknown or non-string value", () => {
    expect(isValidDifficulteRevision("autre")).toBe(false);
    expect(isValidDifficulteRevision(42)).toBe(false);
  });
});

describe("isValidMethodeActuelle", () => {
  it("accepts a known option", () => {
    expect(isValidMethodeActuelle("videos_ou_applis")).toBe(true);
  });

  it("rejects an unknown or non-string value", () => {
    expect(isValidMethodeActuelle("autre")).toBe(false);
    expect(isValidMethodeActuelle(undefined)).toBe(false);
  });
});

describe("isValidDelaiExamen", () => {
  it("accepts a known option", () => {
    expect(isValidDelaiExamen("une_a_trois_semaines")).toBe(true);
  });

  it("rejects an unknown or non-string value", () => {
    expect(isValidDelaiExamen("jamais")).toBe(false);
    expect(isValidDelaiExamen(null)).toBe(false);
  });
});

describe("isValidLieuRevision", () => {
  it("accepts a known option", () => {
    expect(isValidLieuRevision("papier")).toBe(true);
  });

  it("rejects an unknown or non-string value", () => {
    expect(isValidLieuRevision("ailleurs")).toBe(false);
    expect(isValidLieuRevision(null)).toBe(false);
  });
});

describe("isValidTrialCourseId", () => {
  it("accepts a known option", () => {
    expect(isValidTrialCourseId("anatomie")).toBe(true);
    expect(isValidTrialCourseId("secondeguerre")).toBe(true);
  });

  it("rejects an unknown or non-string value", () => {
    expect(isValidTrialCourseId("chimie")).toBe(false);
    expect(isValidTrialCourseId(null)).toBe(false);
  });
});

describe("isValidTrialStep", () => {
  it("accepts a known option", () => {
    expect(isValidTrialStep("quiz")).toBe(true);
    expect(isValidTrialStep("done")).toBe(true);
  });

  it("rejects an unknown or non-string value", () => {
    expect(isValidTrialStep("ailleurs")).toBe(false);
    expect(isValidTrialStep(null)).toBe(false);
  });
});

describe("isValidTrialExamenDate", () => {
  it("accepts an ISO yyyy-mm-dd date, past or future", () => {
    expect(isValidTrialExamenDate("2026-01-15")).toBe(true);
    expect(isValidTrialExamenDate("2020-06-01")).toBe(true);
  });

  it("rejects a malformed or non-string value", () => {
    expect(isValidTrialExamenDate("15/01/2026")).toBe(false);
    expect(isValidTrialExamenDate(null)).toBe(false);
  });
});
