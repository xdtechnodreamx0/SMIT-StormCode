'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Bike,
  Car,
  ChevronDown,
  Crosshair,
  Footprints,
  Loader2,
  MapPin,
  Navigation,
  Play,
  Plus,
  Route,
  TrainFront,
  Trash2,
} from 'lucide-react';
import { formatDistance, formatDuration } from '@/lib/maps-utils';
import type {
  ComputedLiveRoute,
  RouteWaypoint,
  TravelModeOption,
} from '@/types/transit';

const TRAVEL_MODES: Array<{
  id: TravelModeOption;
  label: string;
  icon: typeof Car;
}> = [
  { id: 'DRIVING', label: 'Drive', icon: Car },
  { id: 'TRANSIT', label: 'Transit', icon: TrainFront },
  { id: 'WALKING', label: 'Walk', icon: Footprints },
  { id: 'BICYCLING', label: 'Bike', icon: Bike },
];

interface LiveDirectionsPanelProps {
  origin: RouteWaypoint | null;
  destination: RouteWaypoint | null;
  stops: RouteWaypoint[];
  travelMode: TravelModeOption;
  route: ComputedLiveRoute | null;
  routeLoading: boolean;
  routeError: string | null;
  pickTarget: 'origin' | 'stop' | 'destination' | null;
  onTravelModeChange: (mode: TravelModeOption) => void;
  onPickTargetChange: (target: 'origin' | 'stop' | 'destination' | null) => void;
  onSwapEnds: () => void;
  onRemoveStop: (id: string) => void;
  onMoveStop: (index: number, direction: -1 | 1) => void;
  onClearEnds: (role: 'origin' | 'destination') => void;
  onStartNavigation: () => void;
  onFocusSearch: () => void;
}

export function LiveDirectionsPanel({
  origin,
  destination,
  stops,
  travelMode,
  route,
  routeLoading,
  routeError,
  pickTarget,
  onTravelModeChange,
  onPickTargetChange,
  onSwapEnds,
  onRemoveStop,
  onMoveStop,
  onClearEnds,
  onStartNavigation,
  onFocusSearch,
}: LiveDirectionsPanelProps) {
  const [stepsExpanded, setStepsExpanded] = useState(false);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Travel mode selector */}
      <div
        role="group"
        aria-label="Travel mode"
        className="safar-well-3d grid shrink-0 grid-cols-4 gap-1 rounded-xl border border-border-main bg-card p-1"
      >
        {TRAVEL_MODES.map((m) => {
          const Icon = m.icon;
          const active = travelMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={active}
              onClick={() => onTravelModeChange(m.id)}
              className={`relative flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-medium transition-colors ${
                active ? 'text-accent-text' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="live-travel-mode-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg border border-accent/35 bg-accent-tint"
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Waypoint Stack (A -> Stops -> B) */}
      <div className="mt-2.5 flex-1 space-y-2 overflow-y-auto pr-0.5">
        <div className="safar-card-3d space-y-1.5 rounded-xl border border-border-main bg-card p-2.5">
          {/* Origin (A) */}
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-accent-ink">
              A
            </span>
            <button
              type="button"
              onClick={onFocusSearch}
              className="min-w-0 flex-1 truncate rounded-lg border border-border-main bg-panel px-2.5 py-1.5 text-left text-xs text-ink transition-colors hover:border-accent"
            >
              {origin ? origin.name : 'Choose start location...'}
            </button>
            <button
              type="button"
              onClick={() =>
                onPickTargetChange(pickTarget === 'origin' ? null : 'origin')
              }
              title="Click map to pick Start location"
              aria-label="Click map to pick start location"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                pickTarget === 'origin'
                  ? 'border-accent bg-accent text-accent-ink'
                  : 'border-border-main bg-elevated text-ink-muted hover:border-accent hover:text-accent-text'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
            </button>
            {origin && (
              <button
                type="button"
                onClick={() => onClearEnds('origin')}
                aria-label="Clear start location"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-elevated hover:text-bad-text"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Intermediate Stops */}
          <AnimatePresence initial={false}>
            {stops.map((st, idx) => (
              <motion.div
                key={st.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2 overflow-hidden"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-warn bg-warn-tint text-[10px] font-bold text-warn-text">
                  {idx + 1}
                </span>
                <span className="min-w-0 flex-1 truncate rounded-lg border border-border-main/80 bg-panel px-2.5 py-1.5 text-xs text-ink">
                  {st.name}
                </span>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMoveStop(idx, -1)}
                    aria-label={`Move stop ${idx + 1} up`}
                    className="flex h-6 w-6 items-center justify-center rounded text-ink-muted hover:bg-elevated hover:text-ink disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === stops.length - 1}
                    onClick={() => onMoveStop(idx, 1)}
                    aria-label={`Move stop ${idx + 1} down`}
                    className="flex h-6 w-6 items-center justify-center rounded text-ink-muted hover:bg-elevated hover:text-ink disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveStop(st.id)}
                    aria-label={`Remove stop ${st.name}`}
                    className="flex h-6 w-6 items-center justify-center rounded text-ink-muted hover:bg-elevated hover:text-bad-text"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Destination (B) */}
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ok text-[10px] font-bold text-canvas">
              B
            </span>
            <button
              type="button"
              onClick={onFocusSearch}
              className="min-w-0 flex-1 truncate rounded-lg border border-border-main bg-panel px-2.5 py-1.5 text-left text-xs text-ink transition-colors hover:border-ok"
            >
              {destination ? destination.name : 'Choose destination...'}
            </button>
            <button
              type="button"
              onClick={() =>
                onPickTargetChange(pickTarget === 'destination' ? null : 'destination')
              }
              title="Click map to pick Destination"
              aria-label="Click map to pick destination"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                pickTarget === 'destination'
                  ? 'border-ok bg-ok text-canvas'
                  : 'border-border-main bg-elevated text-ink-muted hover:border-ok hover:text-ok-text'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
            </button>
            {destination && (
              <button
                type="button"
                onClick={() => onClearEnds('destination')}
                aria-label="Clear destination"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-elevated hover:text-bad-text"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Add stop & Swap buttons */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                onPickTargetChange(pickTarget === 'stop' ? null : 'stop')
              }
              className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                pickTarget === 'stop'
                  ? 'border-warn bg-warn text-canvas'
                  : 'border-border-main bg-elevated text-ink-muted hover:border-warn hover:text-warn-text'
              }`}
            >
              <Plus className="h-3 w-3" />
              <span>{pickTarget === 'stop' ? 'Click map for stop' : 'Add Stop on Map'}</span>
            </button>
            <button
              type="button"
              onClick={onSwapEnds}
              className="flex items-center gap-1 rounded-lg border border-border-main bg-elevated px-2.5 py-1 text-[11px] font-medium text-ink-muted transition-colors hover:border-accent hover:text-accent-text"
            >
              <ArrowLeftRight className="h-3 w-3" />
              <span>Swap A/B</span>
            </button>
          </div>
        </div>

        {/* Active pick prompt */}
        {pickTarget && (
          <div className="rounded-lg border border-accent/40 bg-accent-tint px-3 py-2 text-[11px] text-accent-text">
            Click anywhere on the map to set{' '}
            <strong>
              {pickTarget === 'origin'
                ? 'Start (A)'
                : pickTarget === 'destination'
                  ? 'Destination (B)'
                  : 'Intermediate Stop'}
            </strong>
            .
          </div>
        )}

        {/* Route Summary Card */}
        {routeLoading ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-border-main bg-card p-5 text-xs text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin text-accent" />
            <span>Calculating live Google Maps route...</span>
          </div>
        ) : routeError ? (
          <div className="rounded-xl border border-bad/40 bg-bad-tint/40 p-3 text-xs text-bad-text">
            {routeError}
          </div>
        ) : route ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="safar-card-3d-active space-y-2.5 rounded-xl border border-accent/40 bg-card p-3"
          >
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p className="font-mono text-2xl font-bold tabular-nums text-ok-text">
                  {formatDuration(route.durationMillis)}
                </p>
                <p className="text-[11px] text-ink-muted">
                  Actual distance:{' '}
                  <strong className="font-mono tabular-nums text-ink">
                    {formatDistance(route.distanceMeters)}
                  </strong>
                  {stops.length > 0 ? ` · ${stops.length} stop${stops.length > 1 ? 's' : ''}` : ''}
                </p>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-accent-tint px-2 py-0.5 text-[10px] font-semibold text-accent-text">
                <Route className="h-3 w-3" />
                <span>{travelMode}</span>
              </span>
            </div>

            {/* START Navigation button (Google Maps signature CTA!) */}
            <button
              type="button"
              onClick={onStartNavigation}
              className="safar-btn-primary-3d flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-accent-ink transition-opacity hover:opacity-90"
            >
              <Play className="h-4 w-4" fill="currentColor" />
              <span>Start Live Navigation</span>
            </button>

            {/* Turn-by-turn steps accordion */}
            {route.steps.length > 0 && (
              <div className="border-t border-border-main pt-2">
                <button
                  type="button"
                  aria-expanded={stepsExpanded}
                  onClick={() => setStepsExpanded((v) => !v)}
                  className="flex w-full items-center justify-between text-[11px] font-semibold text-accent-text hover:underline"
                >
                  <span>
                    {stepsExpanded
                      ? 'Hide turn-by-turn steps'
                      : `Show ${route.steps.length} turn-by-turn directions`}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      stepsExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {stepsExpanded && (
                    <motion.ol
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="mt-2 max-h-56 space-y-1.5 overflow-y-auto pr-1 text-[11px]"
                    >
                      {route.steps.map((step, i) => (
                        <li
                          key={`${i}-${step.instruction.slice(0, 12)}`}
                          className="flex items-start justify-between gap-2 rounded-lg border border-border-main/60 bg-panel p-2"
                        >
                          <div className="flex min-w-0 items-start gap-2">
                            <Navigation className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
                            <span className="text-ink">{step.instruction}</span>
                          </div>
                          <span className="shrink-0 font-mono text-[10px] tabular-nums text-ink-muted">
                            {formatDistance(step.distanceMeters)}
                          </span>
                        </li>
                      ))}
                    </motion.ol>
                  )}
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        ) : (
          <div className="rounded-xl border border-dashed border-border-strong bg-card p-4 text-center text-xs text-ink-muted">
            <MapPin className="mx-auto mb-1.5 h-5 w-5 text-accent" />
            <p className="font-medium text-ink">Search or click anywhere on Earth</p>
            <p className="mt-1">
              Use the crosshair buttons to click Start &amp; Destination directly on Google Maps, or add multiple stops in between.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
