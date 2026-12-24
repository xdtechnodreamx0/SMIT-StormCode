'use client';

import {
  ArrowLeftRight,
  Bus,
  Car,
  CheckCircle2,
  Leaf,
  Navigation,
  TrainFront,
  Zap,
} from 'lucide-react';
import type {
  FilterMode,
  RouteComparisonResult,
  RouteOption,
} from '@/types/transit';

interface RouteComparatorProps {
  comparison: RouteComparisonResult;
  selectedRouteId: string;
  activeFilter: FilterMode;
  onSelectRoute: (routeId: string) => void;
  onSwap: () => void;
  onCompleteTrip: (option: RouteOption) => void;
  compact?: boolean;
}

function ModeIcon({ mode }: { mode: RouteOption['mode'] }) {
  switch (mode) {
    case 'BRT':
      return <TrainFront className="h-4 w-4 text-[#06b6d4]" />;
    case 'PeoplesBus':
      return <Bus className="h-4 w-4 text-[#10b981]" />;
    case 'Rickshaw':
      return <Navigation className="h-4 w-4 text-[#f59e0b]" />;
    case 'RideHail':
      return <Car className="h-4 w-4 text-[#38bdf8]" />;
    default:
      return <Zap className="h-4 w-4 text-[#a5abbf]" />;
  }
}

function formatFare(option: RouteOption): string {
  if (option.mode === 'RideHail' && option.rideHailDetail) {
    return `PKR ${option.rideHailDetail.bikeFarePkr} / ${option.rideHailDetail.carFarePkr}`;
  }
  const [low, high] = option.farePkrRange;
  return low === high ? `PKR ${low}` : `PKR ${low}–${high}`;
}

function delayTone(status: RouteOption['delayStatus']): string {
  if (status === 'On Time') return 'text-[#6ffbbe]';
  if (status === 'Moderate Delay') return 'text-[#ffdcbf]';
  return 'text-[#ffdad6]';
}

export function RouteComparator({
  comparison,
  selectedRouteId,
  activeFilter,
  onSelectRoute,
  onSwap,
  onCompleteTrip,
  compact = false,
}: RouteComparatorProps) {
  const filteredOptions =
    activeFilter === 'All'
      ? comparison.options
      : comparison.options.filter((o) => o.mode === activeFilter);

  const displayOptions =
    filteredOptions.length > 0 ? filteredOptions : comparison.options;

  const selectedOption =
    comparison.options.find((o) => o.id === selectedRouteId) ??
    comparison.options[0];

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 pb-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-[#a5abbf]">Route Comparison</p>
          <h2 className="mt-0.5 truncate font-display text-base text-[#eef0ff]">
            {comparison.origin.name.split('(')[0].trim()} to{' '}
            {comparison.destination.name.split('(')[0].trim()}
          </h2>
        </div>
        <button
          type="button"
          onClick={onSwap}
          aria-label="Swap route stops"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#2a3040] bg-[#151b2b] text-[#a5abbf] transition-colors duration-150 hover:border-[#06b6d4] hover:text-[#acedff]"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Nearby route hazard warning summary */}
      {comparison.nearHazards.length > 0 && !compact && (
        <div className="mb-2 rounded-lg border border-[#f59e0b]/35 bg-[#4b2800]/55 px-2.5 py-1.5 text-[11px] leading-snug text-[#ffdcbf]">
          <span className="font-semibold tabular-nums">
            {comparison.nearHazards.length} corridor alert
            {comparison.nearHazards.length > 1 ? 's' : ''}
          </span>{' '}
          on surface lanes. BRT track remains On Time.
        </div>
      )}

      {/* 4 Stacked Fare & Time Cards */}
      <div className={`flex-1 space-y-2 overflow-y-auto pr-0.5 ${compact ? 'pb-2' : ''}`}>
        {displayOptions.map((opt) => {
          const isSelected = opt.id === selectedRouteId;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectRoute(opt.id)}
              aria-pressed={isSelected}
              className={`w-full rounded-xl border p-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06b6d4] ${
                isSelected
                  ? 'border-[#06b6d4] bg-[#003640]/55'
                  : 'border-[#2a3040] bg-[#111827] hover:border-[#414658] hover:bg-[#151b2b]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#2a3040] bg-[#0b1120]">
                    <ModeIcon mode={opt.mode} />
                  </span>
                  <span className="truncate text-[13px] font-semibold text-[#eef0ff]">
                    {opt.name}
                  </span>
                </div>
                {opt.badge && (
                  <span
                    className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      opt.badge === 'Best Value'
                        ? 'bg-[#003824] text-[#6ffbbe]'
                        : opt.badge === 'Fastest'
                          ? 'bg-[#003640] text-[#acedff]'
                          : 'bg-[#151b2b] text-[#a5abbf]'
                    }`}
                  >
                    {opt.badge}
                  </span>
                )}
              </div>

              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="font-mono text-[15px] font-semibold tabular-nums text-[#eef0ff]">
                  {formatFare(opt)}
                </span>
                <span className="font-mono text-[13px] font-medium tabular-nums text-[#acedff]">
                  {opt.estimatedMinutes} mins
                </span>
              </div>

              <p className="mt-1 truncate text-[11px] text-[#a5abbf]">{opt.subtitle}</p>

              <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[#a5abbf] tabular-nums">
                  {opt.transfers === 0
                    ? '0 transfers'
                    : `${opt.transfers} transfer${opt.transfers > 1 ? 's' : ''}`}
                  {opt.frequencyLabel ? ` · ${opt.frequencyLabel}` : ''}
                </span>
                <span className={`font-medium ${delayTone(opt.delayStatus)}`}>
                  {opt.delayStatus}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer Distance, CO2 Saved & Complete Trip trigger */}
      <div className="mt-2 border-t border-[#2a3040] pt-2.5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#a5abbf]">
          <span className="font-mono tabular-nums">
            Distance: <strong className="text-[#eef0ff]">{comparison.distanceKm.toFixed(1)} km</strong>
          </span>
          <span className="flex items-center gap-1 font-mono tabular-nums text-[#6ffbbe]">
            <Leaf className="h-3.5 w-3.5" />
            <span>{comparison.co2SavedKg.toFixed(1)} kg CO₂ saved</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => onCompleteTrip(selectedOption)}
          className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg bg-[#06b6d4] px-4 py-2 text-xs font-semibold text-[#001f26] transition-colors duration-150 hover:bg-[#22d3ee] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06b6d4]"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Complete Trip Summary</span>
        </button>

        <p className="mt-1.5 text-center text-[11px] text-[#a5abbf]/75">
          Pre-seeded Karachi corridor model (SMTA-inspired)
        </p>
      </div>
    </div>
  );
}
