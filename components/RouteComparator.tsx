'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  CloudRain,
  Flame,
  Leaf,
  Sun,
} from 'lucide-react';
import type {
  FilterMode,
  RouteComparisonResult,
  RouteOption,
} from '@/types/transit';
import { IsometricHubBadge } from './TransitEmblems';

interface RouteComparatorProps {
  comparison: RouteComparisonResult;
  selectedRouteId: string;
  activeFilter: FilterMode;
  isFavorite: boolean;
  onSelectRoute: (routeId: string) => void;
  onSwap: () => void;
  onToggleFavorite: (option: RouteOption) => void;
  onCompleteTrip: (option: RouteOption) => void;
  compact?: boolean;
}

function ModeBadge({ mode }: { mode: RouteOption['mode'] }) {
  switch (mode) {
    case 'BRT':
      return <IsometricHubBadge code="BRT" color="var(--ss-accent)" size="sm" />;
    case 'PeoplesBus':
      return <IsometricHubBadge code="BUS" color="var(--ss-ok)" size="sm" />;
    case 'Rickshaw':
      return <IsometricHubBadge code="AUTO" color="var(--ss-warn)" size="sm" />;
    case 'RideHail':
      return <IsometricHubBadge code="RIDE" color="#38bdf8" size="sm" />;
    default:
      return <IsometricHubBadge code="KHI" color="var(--ss-border-strong)" size="sm" />;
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
  if (status === 'On Time') return 'text-ok-text';
  if (status === 'Moderate Delay') return 'text-warn-text';
  return 'text-bad-text';
}

function ConditionBannerIcon({ condition }: { condition: RouteComparisonResult['condition'] }) {
  if (condition === 'rain') return <CloudRain className="h-3.5 w-3.5 shrink-0 text-accent" />;
  if (condition === 'rush') return <Flame className="h-3.5 w-3.5 shrink-0 text-warn" />;
  return <Sun className="h-3.5 w-3.5 shrink-0 text-accent" />;
}

export function RouteComparator({
  comparison,
  selectedRouteId,
  activeFilter,
  isFavorite,
  onSelectRoute,
  onSwap,
  onToggleFavorite,
  onCompleteTrip,
  compact = false,
}: RouteComparatorProps) {
  const [showItineraryId, setShowItineraryId] = useState<string | null>(null);

  const filteredOptions =
    activeFilter === 'All'
      ? comparison.options
      : comparison.options.filter((o) => o.mode === activeFilter);

  const displayOptions =
    filteredOptions.length > 0 ? filteredOptions : comparison.options;

  const selectedOption =
    comparison.options.find((o) => o.id === selectedRouteId) ??
    comparison.options[0];

  const isExpanded = (id: string) => showItineraryId === id;

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 pb-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-ink-muted">Route Comparison</p>
          <h2 className="mt-0.5 truncate font-display text-base text-ink">
            {comparison.origin.name.split('/')[0].split('(')[0].trim()} →{' '}
            {comparison.destination.name.split('/')[0].split('(')[0].trim()}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleFavorite(selectedOption)}
            aria-label={isFavorite ? 'Remove route from saved' : 'Save route to favorites'}
            title={isFavorite ? 'Saved' : 'Save route'}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
              isFavorite
                ? 'border-ok bg-ok-tint text-ok-text'
                : 'border-border-main bg-elevated text-ink-muted hover:border-accent hover:text-accent-text'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" fill={isFavorite ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={onSwap}
            aria-label="Swap route stops"
            title="Swap route stops"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-main bg-elevated text-ink-muted transition-colors duration-150 hover:border-accent hover:text-accent-text"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Condition mode notice banner (Day / Rain / Rush) */}
      <AnimatePresence mode="wait">
        {comparison.conditionNotice && (
          <motion.div
            key={comparison.condition}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className={`mb-2 flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] leading-snug ${
              comparison.condition === 'rain'
                ? 'border-accent/40 bg-accent-tint text-accent-text'
                : comparison.condition === 'rush'
                  ? 'border-warn/40 bg-warn-tint text-warn-text'
                  : 'border-border-main bg-elevated text-ink-muted'
            }`}
          >
            <ConditionBannerIcon condition={comparison.condition} />
            <span>{comparison.conditionNotice}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Nearby route hazard warning summary */}
      {comparison.nearHazards.length > 0 && !compact && !comparison.conditionNotice && (
        <div className="mb-2 rounded-lg border border-warn/35 bg-warn-tint px-2.5 py-1.5 text-[11px] leading-snug text-warn-text">
          <span className="font-semibold tabular-nums">
            {comparison.nearHazards.length} corridor alert
            {comparison.nearHazards.length > 1 ? 's' : ''}
          </span>{' '}
          on surface lanes. BRT track remains On Time.
        </div>
      )}

      {/* 4 Stacked Fare & Time Cards */}
      <div className={`flex-1 space-y-2 overflow-y-auto pr-0.5 ${compact ? 'pb-2' : ''}`}>
        {displayOptions.map((opt, index) => {
          const isSelected = opt.id === selectedRouteId;
          const expanded = isSelected && isExpanded(opt.id);
          const reliability = opt.reliabilityScore ?? 80;
          return (
            <motion.div
              key={opt.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: index * 0.04 }}
              className={`rounded-xl border transition-colors duration-150 ${
                isSelected
                  ? 'safar-card-3d-active border-accent bg-accent-tint/70'
                  : 'safar-card-3d border-border-main bg-card hover:border-border-strong hover:bg-elevated'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectRoute(opt.id)}
                aria-pressed={isSelected}
                className={`w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  compact ? 'px-2.5 py-2' : 'p-2.5'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <ModeBadge mode={opt.mode} />
                    <span className="truncate text-[13px] font-semibold text-ink">
                      {opt.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {opt.surgeLabel && (
                      <span className="whitespace-nowrap rounded-full bg-warn-tint px-1.5 py-0.5 text-[10px] font-semibold text-warn-text">
                        {opt.surgeLabel}
                      </span>
                    )}
                    {opt.badge && (
                      <span
                        className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          opt.badge === 'Best Value'
                            ? 'bg-ok-tint text-ok-text'
                            : opt.badge === 'Fastest'
                              ? 'bg-accent-tint text-accent-text'
                              : 'bg-elevated text-ink-muted'
                        }`}
                      >
                        {opt.badge}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <span className="font-mono text-[15px] font-semibold tabular-nums text-ink">
                    {formatFare(opt)}
                  </span>
                  <span className="font-mono text-[13px] font-medium tabular-nums text-accent-text">
                    {opt.estimatedMinutes} mins
                  </span>
                </div>

                <p className="mt-0.5 truncate text-[11px] text-ink-muted">{opt.subtitle}</p>

                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-ink-muted tabular-nums">
                    {opt.transfers === 0
                      ? '0 transfers'
                      : `${opt.transfers} transfer${opt.transfers > 1 ? 's' : ''}`}
                    {opt.frequencyLabel ? ` · ${opt.frequencyLabel}` : ''}
                  </span>
                  <span className={`font-medium ${delayTone(opt.delayStatus)}`}>
                    {opt.delayStatus}
                  </span>
                </div>

                {/* Reliability bar */}
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-border-main">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${reliability}%` }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                      className={`h-full rounded-full ${
                        reliability >= 85
                          ? 'bg-ok'
                          : reliability >= 65
                            ? 'bg-accent'
                            : 'bg-warn'
                      }`}
                    />
                  </div>
                  <span className="font-mono text-[10px] tabular-nums text-ink-muted">
                    {reliability}% on-time
                  </span>
                </div>
              </button>

              {/* Expandable stop itinerary toggle on selected card */}
              {isSelected && !compact && (
                <div className="border-t border-border-main/70 px-2.5 py-1.5">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setShowItineraryId(expanded ? null : opt.id)}
                    className="flex w-full items-center justify-between text-[11px] font-medium text-accent-text hover:underline"
                  >
                    <span>
                      {expanded
                        ? 'Hide stop itinerary'
                        : `View ${opt.stopNames.length} stops & fare details`}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        expanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {expanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden"
                      >
                        <ol className="mt-2 space-y-1.5 border-l border-accent/50 pl-3 text-[11px]">
                          {opt.stopNames.map((stopName, i) => {
                            const isStart = i === 0;
                            const isEnd = i === opt.stopNames.length - 1;
                            return (
                              <li key={`${stopName}-${i}`} className="relative flex items-center justify-between gap-2">
                                <span
                                  aria-hidden="true"
                                  className={`absolute -left-[15.5px] h-2 w-2 rounded-full border ${
                                    isStart
                                      ? 'border-accent bg-accent'
                                      : isEnd
                                        ? 'border-ok bg-ok'
                                        : 'border-accent bg-card'
                                  }`}
                                />
                                <span className={`${isStart || isEnd ? 'font-semibold text-ink' : 'text-ink-muted'}`}>
                                  {stopName}
                                </span>
                                <span className="shrink-0 text-[10px] text-ink-muted">
                                  {isStart ? 'Board' : isEnd ? 'Alight' : 'Stop'}
                                </span>
                              </li>
                            );
                          })}
                        </ol>
                        {opt.fareNote && (
                          <p className="mt-2 rounded-md bg-panel px-2 py-1 text-[10px] text-ink-muted">
                            {opt.fareNote}
                          </p>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Footer Distance, CO2 Saved & Complete Trip trigger */}
      <div className="mt-2 border-t border-border-main pt-2.5">
        <div className="safar-well-3d flex items-center justify-between gap-2 rounded-lg border border-border-main bg-card px-2.5 py-1.5 text-xs text-ink-muted">
          <span className="font-mono tabular-nums">
            Distance: <strong className="text-ink">{comparison.distanceKm.toFixed(1)} km</strong>
          </span>
          <span className="flex items-center gap-1 font-mono tabular-nums text-ok-text">
            <Leaf className="h-3.5 w-3.5" />
            <span>{comparison.co2SavedKg.toFixed(1)} kg CO₂ saved</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => onCompleteTrip(selectedOption)}
          className="safar-btn-primary-3d mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-ink transition-opacity duration-150 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Complete Trip Summary</span>
        </button>

        <p className="mt-1.5 text-center text-[11px] text-ink-muted/80">
          Pre-seeded Karachi corridor model (SMTA-inspired)
        </p>
      </div>
    </div>
  );
}
