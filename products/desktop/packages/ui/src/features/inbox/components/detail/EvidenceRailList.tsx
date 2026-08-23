import type { Signal } from "@posthog/shared/types";
import { signalCardSourceLine } from "@posthog/ui/features/inbox/components/detail/SignalCard";
import { getSourceProductMeta } from "@posthog/ui/features/inbox/components/utils/source-product-icons";
import { RelativeTimestamp } from "@posthog/ui/primitives/RelativeTimestamp";

/** Rail cards stay a scan, not a scroll; the full list is one click away. */
const RAIL_PREVIEW_COUNT = 6;

export function evidenceAnchorId(signalId: string): string {
  return `evidence-${signalId}`;
}

export function scrollToEvidence(anchorId: string): void {
  document
    .getElementById(anchorId)
    ?.scrollIntoView({ behavior: "smooth", block: "center" });
}

/**
 * The rail's compact index of the report's evidence: source, age, and two
 * lines of the finding. The full cards (with replay players and stack traces)
 * render wide in the main column; clicking a rail card scrolls to its full
 * counterpart rather than cramming that content into 300px.
 */
export function EvidenceRailList({ signals }: { signals: Signal[] }) {
  const shown = signals.slice(0, RAIL_PREVIEW_COUNT);
  const hidden = signals.length - shown.length;
  return (
    <div className="flex flex-col gap-1.5">
      {shown.map((signal) => {
        const meta = getSourceProductMeta(signal.source_product);
        const Icon = meta?.Icon;
        return (
          <button
            type="button"
            key={signal.signal_id}
            onClick={() => scrollToEvidence(evidenceAnchorId(signal.signal_id))}
            className="rounded-(--radius-2) border border-(--gray-5) bg-(--gray-2) p-2 text-left transition-colors hover:border-(--gray-7) hover:bg-(--gray-3)"
          >
            <div className="mb-1 flex items-center gap-1.5 text-[11px] text-gray-10">
              {Icon && <Icon size={12} className="shrink-0" />}
              <span className="min-w-0 truncate font-medium">
                {signalCardSourceLine(signal)}
              </span>
              <span className="ml-auto shrink-0">
                <RelativeTimestamp
                  timestamp={signal.timestamp}
                  className="text-[11px]"
                />
              </span>
            </div>
            <p className="line-clamp-2 text-[12px] text-gray-12 leading-snug">
              {signal.content}
            </p>
          </button>
        );
      })}
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => scrollToEvidence("report-evidence")}
          className="self-start text-[12px] text-gray-10 underline decoration-dotted underline-offset-2 transition-colors hover:text-gray-12"
        >
          Show all {signals.length}
        </button>
      )}
    </div>
  );
}
