import type { ReportTimelineEntry } from "@posthog/core/inbox/reportTimeline";
import { RelativeTimestamp } from "@posthog/ui/primitives/RelativeTimestamp";

/**
 * The report's dated beats as a compact rail list: dot, label, time. Content
 * comes from `buildReportTimeline`; this only draws it.
 */
export function ReportTimeline({
  entries,
}: {
  entries: ReportTimelineEntry[];
}) {
  return (
    <ol className="flex flex-col">
      {entries.map((entry, index) => (
        <li key={entry.key} className="relative pb-3 pl-4 last:pb-0">
          <span
            aria-hidden
            className="absolute top-[5px] left-0 size-[7px] rounded-full bg-(--gray-8)"
          />
          {index < entries.length - 1 && (
            <span
              aria-hidden
              className="absolute top-[14px] bottom-0 left-[3px] w-px bg-(--gray-5)"
            />
          )}
          <div className="flex items-baseline justify-between gap-2">
            <span className="min-w-0 text-[12.5px] text-gray-12 leading-snug">
              {entry.label}
            </span>
            <span className="flex shrink-0 items-baseline gap-1.5">
              {entry.chip && (
                <span className="rounded bg-(--gray-3) px-1 text-[10.5px] text-gray-11 tabular-nums">
                  {entry.chip}
                </span>
              )}
              {entry.timestamp && (
                <RelativeTimestamp
                  timestamp={entry.timestamp}
                  className="text-[11.5px] text-gray-10"
                />
              )}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}
