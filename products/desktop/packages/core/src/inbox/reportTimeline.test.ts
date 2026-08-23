import type { SignalReport } from "@posthog/shared/types";
import { describe, expect, it } from "vitest";

import { buildReportTimeline } from "./reportTimeline";

function report(overrides: Partial<SignalReport> = {}): SignalReport {
  return {
    id: "r",
    title: "t",
    summary: null,
    status: "ready",
    total_weight: 1,
    signal_count: 1,
    created_at: "2026-08-01T00:00:00Z",
    updated_at: "2026-08-10T00:00:00Z",
    artefact_count: 0,
    ...overrides,
  } as SignalReport;
}

const RESEARCH = { type: "task_run", content: { type: "research" } };
const IMPLEMENTATION = { type: "task_run", content: { type: "implementation" } };

describe("buildReportTimeline", () => {
  it("orders the full journey chronologically, timeless facts last", () => {
    const entries = buildReportTimeline({
      report: report({
        implementation_pr_url: "https://github.com/o/r/pull/1",
        implementation_pr_merged: true,
      }),
      artefacts: [
        { ...RESEARCH, created_at: "2026-08-02T00:00:00Z" },
        { ...IMPLEMENTATION, created_at: "2026-08-03T00:00:00Z" },
      ],
      signals: [
        { timestamp: "2026-08-01T00:00:00Z" },
        { timestamp: "2026-08-09T00:00:00Z" },
      ],
    });
    expect(entries.map((entry) => entry.key)).toEqual([
      "first-evidence",
      "research",
      "fix-started",
      "latest-evidence",
      "fix-merged",
    ]);
    expect(entries.find((e) => e.key === "latest-evidence")?.chip).toBe(
      "2 findings",
    );
    expect(entries.find((e) => e.key === "fix-merged")?.timestamp).toBeNull();
  });

  it("degrades to a single first-evidence beat from the report row alone", () => {
    const entries = buildReportTimeline({ report: report() });
    expect(entries).toEqual([
      {
        key: "first-evidence",
        label: "First evidence",
        timestamp: "2026-08-01T00:00:00Z",
      },
    ]);
  });

  it("an unmerged fix has started but not merged", () => {
    const entries = buildReportTimeline({
      report: report({ implementation_pr_url: "https://github.com/o/r/pull/1" }),
      artefacts: [{ ...IMPLEMENTATION, created_at: "2026-08-03T00:00:00Z" }],
    });
    expect(entries.map((entry) => entry.key)).toEqual([
      "first-evidence",
      "fix-started",
    ]);
  });

  it("repeat research collapses to the latest run with a count", () => {
    const entries = buildReportTimeline({
      report: report(),
      artefacts: [
        { ...RESEARCH, created_at: "2026-08-02T00:00:00Z" },
        { ...RESEARCH, created_at: "2026-08-07T00:00:00Z" },
      ],
    });
    const research = entries.find((entry) => entry.key === "research");
    expect(research?.timestamp).toBe("2026-08-07T00:00:00Z");
    expect(research?.chip).toBe("2 runs");
  });

  it("archived appears only while the report is suppressed", () => {
    const dismissal = { type: "dismissal", created_at: "2026-08-05T00:00:00Z" };
    const archived = buildReportTimeline({
      report: report({ status: "suppressed" }),
      artefacts: [dismissal],
    });
    expect(archived.some((entry) => entry.key === "archived")).toBe(true);
    // A restored report's old dismissal artefact is history, not state.
    const restored = buildReportTimeline({
      report: report({ status: "ready" }),
      artefacts: [dismissal],
    });
    expect(restored.some((entry) => entry.key === "archived")).toBe(false);
  });
});
