import type { SignalReport } from "@posthog/shared/types";

export interface ReportTimelineEntry {
  key: string;
  label: string;
  /** ISO timestamp; null for facts recorded without one (a merged fix). */
  timestamp: string | null;
  /** Short qualifier rendered beside the entry (a count). */
  chip?: string;
}

/** The artefact fields the timeline reads, structural so any row shape fits. */
interface TimelineArtefact {
  type: string;
  created_at: string;
  content?: unknown;
}

interface TimelineSignal {
  timestamp: string;
}

function taskRunType(content: unknown): string | null {
  if (typeof content !== "object" || content === null) return null;
  const type = (content as { type?: unknown }).type;
  return typeof type === "string" ? type : null;
}

/**
 * The report's life as dated beats: evidence arriving, research running, the
 * fix starting and merging, the archive decision. Derived entirely from data
 * the detail page already fetches — the report row, its artefact log, and its
 * contributing signals — because the API serializes no dedicated lifecycle
 * timestamps. Facts without a stored time (a merged fix) sort last with a
 * null timestamp rather than borrowing a wrong one.
 */
export function buildReportTimeline(input: {
  report: SignalReport;
  artefacts?: TimelineArtefact[];
  signals?: TimelineSignal[];
}): ReportTimelineEntry[] {
  const { report } = input;
  const artefacts = input.artefacts ?? [];
  const signals = input.signals ?? [];
  const entries: ReportTimelineEntry[] = [];

  const signalTimes = signals
    .map((signal) => signal.timestamp)
    .filter(Boolean)
    .sort();
  const firstEvidence = signalTimes[0] ?? report.created_at;
  entries.push({
    key: "first-evidence",
    label: "First evidence",
    timestamp: firstEvidence,
  });
  const latestEvidence = signalTimes[signalTimes.length - 1];
  if (signals.length > 1 && latestEvidence && latestEvidence !== firstEvidence) {
    entries.push({
      key: "latest-evidence",
      label: "Latest evidence",
      timestamp: latestEvidence,
      chip: `${signals.length} findings`,
    });
  }

  const researchRuns = artefacts
    .filter(
      (artefact) =>
        artefact.type === "task_run" &&
        taskRunType(artefact.content) === "research",
    )
    .map((artefact) => artefact.created_at)
    .sort();
  const latestResearch = researchRuns[researchRuns.length - 1];
  if (latestResearch) {
    entries.push({
      key: "research",
      label: "Research ran",
      timestamp: latestResearch,
      chip: researchRuns.length > 1 ? `${researchRuns.length} runs` : undefined,
    });
  }

  const fixStarted = artefacts
    .filter(
      (artefact) =>
        artefact.type === "task_run" &&
        taskRunType(artefact.content) === "implementation",
    )
    .map((artefact) => artefact.created_at)
    .sort()[0];
  if (fixStarted) {
    entries.push({ key: "fix-started", label: "Fix started", timestamp: fixStarted });
  }

  if (report.implementation_pr_url && report.implementation_pr_merged) {
    entries.push({ key: "fix-merged", label: "Fix merged", timestamp: null });
  }

  const dismissal = artefacts.find((artefact) => artefact.type === "dismissal");
  if (dismissal && report.status === "suppressed") {
    entries.push({
      key: "archived",
      label: "Archived",
      timestamp: dismissal.created_at,
    });
  }

  return entries.sort((a, b) => {
    if (a.timestamp === null) return 1;
    if (b.timestamp === null) return -1;
    return a.timestamp.localeCompare(b.timestamp);
  });
}
