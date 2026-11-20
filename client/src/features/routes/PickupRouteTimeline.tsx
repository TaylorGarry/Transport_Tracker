import { ArrowDown, MapPin } from "lucide-react";
import { ArrowRight } from "lucide-react";

interface PickupRouteTimelineProps {
  pickupLocations: string[];
  /** "compact" for table cells, "full" for cards/modals */
  variant?: "compact" | "full";
  /** Max items to show in compact mode before "+N more" */
  maxVisible?: number;
}

/**
 * Renders the pickup locations as an ordered vertical timeline
 * — first item = starting point, last item = end point.
 */
export const PickupRouteTimeline = ({
  pickupLocations,
  variant = "full",
  maxVisible = 3,
}: PickupRouteTimelineProps) => {
  if (!pickupLocations.length) {
    return <span className="text-xs font-medium text-slate-400">No pickup points</span>;
  }

  // ---------- COMPACT (table cell) ----------
  if (variant === "compact") {
    const visible = pickupLocations.slice(0, maxVisible);
    const remaining = pickupLocations.length - visible.length;

    return (
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
        {visible.map((location, index) => (
          <div key={`${location}-${index}`} className="flex items-center gap-1.5">
            {/* Numbered Dot */}
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ring-1 ring-inset ${
                index === 0
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                  : index === pickupLocations.length - 1
                  ? "bg-red-50 text-red-700 ring-red-200"
                  : "bg-blue-50 text-blue-700 ring-blue-200"
              }`}
            >
              {index + 1}
            </span>
            
            {/* Location Name */}
            <span className="max-w-[120px] truncate text-[11px] font-semibold text-slate-700" title={location}>
              {location}
            </span>

            {/* Arrow separator (hide on last visible item if no more items) */}
            {(index < visible.length - 1 || remaining > 0) ? (
              <ArrowRight size={12} className="text-slate-300" />
            ) : null}
          </div>
        ))}
        
        {/* +N More Badge */}
        {remaining > 0 ? (
          <span 
            className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-inset ring-slate-200" 
            title={pickupLocations.slice(maxVisible).join(", ")}
          >
            +{remaining} more
          </span>
        ) : null}
      </div>
    );
  }

  // ---------- FULL (cards & modals) ----------
  return (
    <ol className="space-y-0">
      {pickupLocations.map((location, index) => {
        const isFirst = index === 0;
        const isLast = index === pickupLocations.length - 1;
        return (
          <li key={`${location}-${index}`} className="relative flex gap-3 pb-3 last:pb-0">
            {/* Vertical connector line */}
            {!isLast ? (
              <span className="absolute left-[11px] top-6 h-[calc(100%-1rem)] w-0.5 bg-gradient-to-b from-blue-200 to-blue-100" />
            ) : null}

            {/* Numbered dot */}
            <span
              className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ring-2 ring-white ${
                isFirst
                  ? "bg-emerald-500 text-white shadow-sm shadow-emerald-500/30"
                  : isLast
                  ? "bg-red-500 text-white shadow-sm shadow-red-500/30"
                  : "bg-blue-100 text-blue-700"
              }`}
            >
              {index + 1}
            </span>

            {/* Location text */}
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="break-words text-xs font-semibold text-slate-800 sm:text-sm">
                {location}
              </p>
              {isFirst ? (
                <span className="mt-0.5 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-emerald-600">
                  <MapPin size={9} /> Starting point
                </span>
              ) : isLast ? (
                <span className="mt-0.5 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-red-600">
                  <MapPin size={9} /> End point
                </span>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
};