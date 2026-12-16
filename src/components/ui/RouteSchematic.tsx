import { useId } from 'react';
import { Clock, MapPin, Navigation } from 'lucide-react';
import { formatDuration } from './RideCard';

interface RouteSchematicProps {
  origin: string;
  destination: string;
  stops: string[];
  departureTime: string;
  distanceKm: number;
  estimatedDurationMin: number;
}

export function RouteSchematic({
  origin,
  destination,
  stops,
  departureTime,
  distanceKm,
  estimatedDurationMin,
}: RouteSchematicProps) {
  const gridPatternId = useId();
  const waypoints = [origin, ...stops, destination];
  const nodeCount = waypoints.length;

  // Compute exact waypoint coordinates so every node sits precisely on the route path
  const startX = 68;
  const endX = 652;
  const points = waypoints.map((place, idx) => {
    const t = nodeCount === 1 ? 0.5 : idx / (nodeCount - 1);
    const x = Math.round(startX + t * (endX - startX));
    // Gentle scenic highway arch peaking slightly upward in the middle
    const y = Math.round(78 - Math.sin(t * Math.PI) * 18);
    return { place, x, y, isEndpoint: idx === 0 || idx === nodeCount - 1, idx };
  });

  // Build smooth SVG path passing strictly through all waypoint coordinates
  const pathD = points.reduce((acc, pt, i) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = points[i - 1];
    const midX = Math.round((prev.x + pt.x) / 2);
    return `${acc} C ${midX} ${prev.y}, ${midX} ${pt.y}, ${pt.x} ${pt.y}`;
  }, '');

  return (
    <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-[#1E3548] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Navigation className="h-4 w-4 text-[#18A999]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#102B3F] dark:text-white">
            Route Corridor Overview
          </h2>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          <span>{distanceKm} km</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDuration(estimatedDurationMin)} est.
          </span>
        </div>
      </div>

      {/* Crisp SVG schematic corridor map with zero text/line overlap */}
      <div className="relative bg-[#F8FAFC] dark:bg-[#0D1C28] px-6 py-7">
        <svg
          viewBox="0 0 720 140"
          className="w-full h-32 sm:h-36"
          role="img"
          aria-label={`Route map from ${origin} to ${destination}${stops.length ? ` via ${stops.join(', ')}` : ''}`}
        >
          <defs>
            <pattern id={gridPatternId} width="36" height="36" patternUnits="userSpaceOnUse">
              <path
                d="M 36 0 L 0 0 0 36"
                fill="none"
                stroke="currentColor"
                className="text-slate-200/70 dark:text-slate-700/30"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="720" height="140" fill={`url(#${gridPatternId})`} rx="8" />

          {/* Route highway path passing exactly through every waypoint */}
          <path
            d={pathD}
            fill="none"
            stroke="#18A999"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {points.map((pt) => {
            // Place labels cleanly below every node with ample clearance from the curve
            const labelY = pt.y + 30;
            const anchor =
              pt.idx === 0 ? 'start' : pt.idx === nodeCount - 1 ? 'end' : 'middle';
            const labelX =
              pt.idx === 0 ? pt.x - 6 : pt.idx === nodeCount - 1 ? pt.x + 6 : pt.x;

            return (
              <g key={`${pt.place}-${pt.idx}`}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={pt.isEndpoint ? 8 : 5.5}
                  className={
                    pt.isEndpoint
                      ? 'fill-[#102B3F] dark:fill-[#F4B942] stroke-white dark:stroke-[#0D1C28]'
                      : 'fill-white dark:fill-[#112231] stroke-[#18A999]'
                  }
                  strokeWidth="3"
                />
                <text
                  x={labelX}
                  y={labelY}
                  textAnchor={anchor}
                  className="fill-[#102B3F] dark:fill-[#E6EEF4] text-[12px] font-semibold"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {pt.place.length > 18 ? `${pt.place.slice(0, 17)}…` : pt.place}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Accessible waypoint list below schematic */}
        <ol className="mt-4 pt-4 border-t border-slate-200/80 dark:border-[#1E3548] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
          {waypoints.map((place, idx) => (
            <li key={`step-${place}-${idx}`} className="inline-flex items-center gap-1.5">
              <MapPin
                className={`h-3.5 w-3.5 ${idx === 0 || idx === nodeCount - 1 ? 'text-[#18A999]' : 'text-slate-400'}`}
                aria-hidden="true"
              />
              <span className="font-medium text-[#102B3F] dark:text-white">{place}</span>
              {idx === 0 && (
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  ({departureTime})
                </span>
              )}
              {idx === nodeCount - 1 && (
                <span className="text-slate-500 dark:text-slate-400">(Destination)</span>
              )}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
