'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  Bookmark,
  Clock,
  Compass,
  Layers,
  Map as MapIcon,
  MapPin,
  Sparkles,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import {
  CONDITION_META,
  KARACHI_CORRIDORS,
  KARACHI_STOPS,
  SEEDED_HAZARDS,
  compareRoutes,
  getStopById,
} from '@/data/karachi-routes';
import { STORAGE_KEYS, readStorage, writeStorage } from '@/lib/storage';
import type {
  ChatMessage,
  ConditionMode,
  FavoriteRoute,
  FilterMode,
  HazardReport,
  HazardSeverity,
  RouteOption,
  TransitMode,
  TripHistoryEntry,
} from '@/types/transit';
import { ChatDrawer } from './ChatDrawer';
import { IntroSplash } from './IntroSplash';
import { LiveTicker } from './LiveTicker';
import { OutroModal } from './OutroModal';
import { ReportModal } from './ReportModal';
import { RouteComparator } from './RouteComparator';
import { TopNav } from './TopNav';
import { TransitMapClient } from './TransitMapClient';

type MobileTab = 'map' | 'routes' | 'alerts' | 'report';
type RailTab = 'routes' | 'corridors' | 'saved' | 'history';
type SeverityFilter = 'All' | HazardSeverity;

interface SavedTripState {
  originId: string;
  destinationId: string;
  selectedRouteId: string;
}

const DEFAULT_TRIP: SavedTripState = {
  originId: 'nazimabad-1',
  destinationId: 'saddar',
  selectedRouteId: 'opt-brt',
};

const RAIL_TABS: Array<{ id: RailTab; label: string; icon: typeof Compass }> = [
  { id: 'routes', label: 'Routes', icon: Compass },
  { id: 'corridors', label: 'Corridors', icon: Layers },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'history', label: 'History', icon: Clock },
];

function modeToRouteId(mode?: TransitMode | null): string | null {
  switch (mode) {
    case 'BRT':
      return 'opt-brt';
    case 'PeoplesBus':
    case 'LocalBus':
      return 'opt-peoples';
    case 'Rickshaw':
      return 'opt-rickshaw';
    case 'RideHail':
      return 'opt-ridehail';
    default:
      return null;
  }
}

export function SafarSaathiApp() {
  const [hydrated, setHydrated] = useState(false);
  const [originId, setOriginId] = useState(DEFAULT_TRIP.originId);
  const [destinationId, setDestinationId] = useState(DEFAULT_TRIP.destinationId);
  const [selectedRouteId, setSelectedRouteId] = useState(DEFAULT_TRIP.selectedRouteId);
  const [activeFilter, setActiveFilter] = useState<FilterMode>('All');
  const [condition, setCondition] = useState<ConditionMode>('night');
  const [railTab, setRailTab] = useState<RailTab>('routes');
  const [highlightedCorridorId, setHighlightedCorridorId] = useState<string | null>(null);
  const [replayKey, setReplayKey] = useState(0);

  const [hazards, setHazards] = useState<HazardReport[]>(SEEDED_HAZARDS);
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('All');
  const [favorites, setFavorites] = useState<FavoriteRoute[]>([]);
  const [history, setHistory] = useState<TripHistoryEntry[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [chatOpen, setChatOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [outroRoute, setOutroRoute] = useState<RouteOption | null>(null);
  const [pickPinMode, setPickPinMode] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>('map');

  const [reportLocation, setReportLocation] = useState<{
    lat: number;
    lng: number;
    label: string;
  }>({
    lat: 24.8858,
    lng: 67.0345,
    label: 'Lasbela Chowk BRT Corridor',
  });

  // Hydrate persisted state from localStorage safely after mount
  useEffect(() => {
    const timer = setTimeout(() => {
      const savedTheme = readStorage<ConditionMode>(STORAGE_KEYS.theme, 'night');
      if (['night', 'day', 'rain', 'rush'].includes(savedTheme)) {
        setCondition(savedTheme);
      }

      const savedTrip = readStorage<SavedTripState>(STORAGE_KEYS.trip, DEFAULT_TRIP);
      if (getStopById(savedTrip.originId)) setOriginId(savedTrip.originId);
      if (getStopById(savedTrip.destinationId)) setDestinationId(savedTrip.destinationId);
      if (savedTrip.selectedRouteId) setSelectedRouteId(savedTrip.selectedRouteId);

      const savedReports = readStorage<HazardReport[]>(STORAGE_KEYS.reports, []);
      if (Array.isArray(savedReports) && savedReports.length > 0) {
        const merged = [
          ...savedReports.filter((r) => !r.isSeeded),
          ...SEEDED_HAZARDS,
        ];
        setHazards(merged);
      }

      const savedFavs = readStorage<FavoriteRoute[]>(STORAGE_KEYS.favorites, []);
      if (Array.isArray(savedFavs)) setFavorites(savedFavs);

      const savedHist = readStorage<TripHistoryEntry[]>(STORAGE_KEYS.history, []);
      if (Array.isArray(savedHist)) setHistory(savedHist);

      const savedChat = readStorage<ChatMessage[]>(STORAGE_KEYS.chat, []);
      if (Array.isArray(savedChat)) setMessages(savedChat);

      setHydrated(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Apply data-theme attribute globally & persist
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', condition);
    if (hydrated) {
      writeStorage<ConditionMode>(STORAGE_KEYS.theme, condition);
    }
  }, [condition, hydrated]);

  // Persist trip selections
  useEffect(() => {
    if (!hydrated) return;
    writeStorage<SavedTripState>(STORAGE_KEYS.trip, {
      originId,
      destinationId,
      selectedRouteId,
    });
  }, [hydrated, originId, destinationId, selectedRouteId]);

  // Persist chat, favorites & history
  useEffect(() => {
    if (!hydrated) return;
    writeStorage<ChatMessage[]>(STORAGE_KEYS.chat, messages.slice(-30));
  }, [hydrated, messages]);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage<FavoriteRoute[]>(STORAGE_KEYS.favorites, favorites);
  }, [hydrated, favorites]);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage<TripHistoryEntry[]>(STORAGE_KEYS.history, history.slice(0, 20));
  }, [hydrated, history]);

  const comparison = useMemo(
    () => compareRoutes(originId, destinationId, hazards, condition),
    [originId, destinationId, hazards, condition]
  );

  const selectedRoute = useMemo(
    () =>
      comparison.options.find((o) => o.id === selectedRouteId) ??
      comparison.options[0] ??
      null,
    [comparison, selectedRouteId]
  );

  const filteredHazards = useMemo(
    () =>
      severityFilter === 'All'
        ? hazards
        : hazards.filter((h) => h.severity === severityFilter),
    [hazards, severityFilter]
  );

  const isCurrentFavorite = useMemo(
    () =>
      favorites.some(
        (f) =>
          f.originId === originId &&
          f.destinationId === destinationId &&
          f.routeId === (selectedRoute?.id ?? selectedRouteId)
      ),
    [favorites, originId, destinationId, selectedRoute, selectedRouteId]
  );

  const cumulativeSavings = useMemo(
    () =>
      history.reduce(
        (acc, h) => ({
          pkr: acc.pkr + h.savedPkr,
          co2: acc.co2 + h.co2SavedKg,
        }),
        { pkr: 0, co2: 0 }
      ),
    [history]
  );

  const handleSwap = useCallback(() => {
    setOriginId(destinationId);
    setDestinationId(originId);
  }, [originId, destinationId]);

  const handleSelectStop = useCallback(
    (stopId: string, role: 'origin' | 'destination') => {
      if (role === 'origin') setOriginId(stopId);
      else setDestinationId(stopId);
      const stop = getStopById(stopId);
      if (stop) {
        setReportLocation({ lat: stop.lat, lng: stop.lng, label: stop.name });
      }
    },
    []
  );

  const handleFilterChange = useCallback((filter: FilterMode) => {
    setActiveFilter(filter);
    setHighlightedCorridorId(null);
    if (filter !== 'All') {
      const targetId = modeToRouteId(filter);
      if (targetId) setSelectedRouteId(targetId);
    }
  }, []);

  const handleApplyAiRoute = useCallback(
    (params: {
      originStopId?: string | null;
      destinationStopId?: string | null;
      recommendedRouteId?: string | null;
      recommendedMode?: TransitMode | null;
    }) => {
      if (params.originStopId && getStopById(params.originStopId)) {
        setOriginId(params.originStopId);
      }
      if (params.destinationStopId && getStopById(params.destinationStopId)) {
        setDestinationId(params.destinationStopId);
      }
      const mapped = params.recommendedRouteId || modeToRouteId(params.recommendedMode);
      if (mapped) setSelectedRouteId(mapped);
      setActiveFilter('All');
      setRailTab('routes');
    },
    []
  );

  const handleToggleFavorite = useCallback(
    (option: RouteOption) => {
      const existing = favorites.find(
        (f) =>
          f.originId === originId &&
          f.destinationId === destinationId &&
          f.routeId === option.id
      );
      if (existing) {
        setFavorites((prev) => prev.filter((f) => f.id !== existing.id));
        return;
      }
      const originName = comparison.origin.name.split('(')[0].trim();
      const destName = comparison.destination.name.split('(')[0].trim();
      const fav: FavoriteRoute = {
        id: `fav-${Date.now()}`,
        originId,
        destinationId,
        routeId: option.id,
        label: `${originName} → ${destName} (${option.name})`,
        savedAt: new Date().toISOString(),
      };
      setFavorites((prev) => [fav, ...prev].slice(0, 12));
    },
    [favorites, originId, destinationId, comparison.origin.name, comparison.destination.name]
  );

  const handleCompleteTrip = useCallback(
    (option: RouteOption) => {
      setOutroRoute(option);
      const chosenFare =
        option.mode === 'RideHail' && option.rideHailDetail
          ? option.rideHailDetail.bikeFarePkr
          : option.farePkrRange[0];
      const savedPkr = Math.max(0, Math.round(comparison.carBaselineFarePkr - chosenFare));
      const entry: TripHistoryEntry = {
        id: `trip-${Date.now()}`,
        originName: comparison.origin.name.split('(')[0].trim(),
        destinationName: comparison.destination.name.split('(')[0].trim(),
        routeName: option.name,
        mode: option.mode,
        durationMins: option.estimatedMinutes,
        farePkr: chosenFare,
        savedPkr,
        co2SavedKg: comparison.co2SavedKg,
        distanceKm: comparison.distanceKm,
        condition,
        completedAt: new Date().toISOString(),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 20));
    },
    [comparison, condition]
  );

  const handleAddHazard = useCallback((report: HazardReport) => {
    setHazards((prev) => {
      const next = [report, ...prev];
      const userOnly = next.filter((h) => !h.isSeeded);
      writeStorage<HazardReport[]>(STORAGE_KEYS.reports, userOnly);
      return next;
    });
  }, []);

  const handleConfirmHazard = useCallback((id: string) => {
    setHazards((prev) => {
      const next = prev.map((h) =>
        h.id === id ? { ...h, confirmations: (h.confirmations ?? 1) + 1 } : h
      );
      const userOnly = next.filter((h) => !h.isSeeded);
      writeStorage<HazardReport[]>(STORAGE_KEYS.reports, userOnly);
      return next;
    });
  }, []);

  const handleDeleteUserHazard = useCallback((id: string) => {
    setHazards((prev) => {
      const next = prev.filter((h) => h.id !== id);
      const userOnly = next.filter((h) => !h.isSeeded);
      writeStorage<HazardReport[]>(STORAGE_KEYS.reports, userOnly);
      return next;
    });
  }, []);

  const handleStartReposition = useCallback(() => {
    setReportOpen(false);
    setPickPinMode(true);
    setMobileTab('map');
  }, []);

  const handlePickLocation = useCallback((lat: number, lng: number) => {
    setReportLocation({
      lat,
      lng,
      label: `Custom Map Pin (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
    });
    setPickPinMode(false);
    setReportOpen(true);
  }, []);

  const handleReplayIntro = useCallback(() => {
    setOutroRoute(null);
    setReplayKey((k) => k + 1);
  }, []);

  const handleIntroDone = useCallback(() => {
    // Intro fades cleanly and reveals the already-mounted live map
  }, []);

  const openReportAtOrigin = useCallback(() => {
    const stop = getStopById(originId);
    if (stop && !reportLocation.label.startsWith('Custom Map Pin')) {
      setReportLocation({ lat: stop.lat, lng: stop.lng, label: stop.name });
    }
    setReportOpen(true);
  }, [originId, reportLocation.label]);

  const handlePlanAnother = useCallback(() => {
    setOutroRoute(null);
    setMobileTab('routes');
    setRailTab('routes');
    setActiveFilter('All');
    const select =
      document.getElementById('origin-desktop') ?? document.getElementById('origin-mobile');
    select?.focus();
  }, []);

  const renderCorridorsTab = () => (
    <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
      <div className="flex items-center justify-between pb-1">
        <p className="text-xs font-medium text-ink-muted">
          6 Verified Karachi Corridors
        </p>
        {highlightedCorridorId && (
          <button
            type="button"
            onClick={() => setHighlightedCorridorId(null)}
            className="text-[11px] font-medium text-accent-text hover:underline"
          >
            Clear highlight
          </button>
        )}
      </div>
      {KARACHI_CORRIDORS.map((c) => {
        const active = highlightedCorridorId === c.id;
        return (
          <div
            key={c.id}
            className={`rounded-xl border p-3 text-xs transition-colors ${
              active
                ? 'border-accent bg-accent-tint/60'
                : 'border-border-main bg-card hover:border-border-strong'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-3 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: c.color }}
                />
                <span className="truncate font-semibold text-ink">{c.name}</span>
              </div>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-muted">
                ~{condition === 'rain' ? c.baseHeadwayMins + 3 : c.baseHeadwayMins}m
              </span>
            </div>
            {c.corridorNote && (
              <p className="mt-1 text-[11px] leading-snug text-ink-muted">
                {c.corridorNote}
              </p>
            )}
            <div className="mt-2 flex flex-wrap gap-1">
              {c.stopIds.map((sid) => {
                const stop = getStopById(sid);
                if (!stop) return null;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => {
                      setOriginId(sid);
                      setHighlightedCorridorId(c.id);
                    }}
                    className="rounded-md border border-border-main bg-panel px-1.5 py-0.5 text-[10px] text-ink-muted transition-colors hover:border-accent hover:text-ink"
                    title={`Set ${stop.name} as origin`}
                  >
                    {stop.name.split('(')[0].trim()}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setHighlightedCorridorId(active ? null : c.id)}
              className="mt-2 w-full rounded-md border border-border-main bg-elevated py-1 text-[11px] font-medium text-accent-text transition-colors hover:border-accent"
            >
              {active ? 'Highlighted on Map' : 'Highlight Corridor'}
            </button>
          </div>
        );
      })}
    </div>
  );

  const renderSavedTab = () => (
    <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
      <p className="pb-1 text-xs font-medium text-ink-muted">
        Saved Routes ({favorites.length})
      </p>
      {favorites.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-strong bg-card p-5 text-center text-xs text-ink-muted">
          <Bookmark className="mx-auto mb-2 h-5 w-5 text-ink-muted/70" />
          <p className="font-medium text-ink">No saved routes yet</p>
          <p className="mt-1">
            Tap the bookmark icon in the Routes tab to save frequent Karachi trips.
          </p>
        </div>
      ) : (
        favorites.map((fav) => (
          <div
            key={fav.id}
            className="flex items-start justify-between gap-2 rounded-xl border border-border-main bg-card p-3 text-xs"
          >
            <button
              type="button"
              onClick={() => {
                setOriginId(fav.originId);
                setDestinationId(fav.destinationId);
                setSelectedRouteId(fav.routeId);
                setRailTab('routes');
              }}
              className="min-w-0 flex-1 text-left"
            >
              <p className="truncate font-semibold text-ink">{fav.label}</p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                Saved {new Date(fav.savedAt).toLocaleDateString()}
              </p>
            </button>
            <button
              type="button"
              onClick={() => setFavorites((prev) => prev.filter((x) => x.id !== fav.id))}
              aria-label={`Remove saved route ${fav.label}`}
              className="rounded-md p-1 text-ink-muted hover:bg-elevated hover:text-bad-text"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))
      )}
    </div>
  );

  const renderHistoryTab = () => (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="mb-2.5 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-ok/35 bg-ok-tint/60 p-2.5">
          <p className="text-[10px] font-medium text-ok-text">Total PKR Saved</p>
          <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-ok-text">
            Rs {cumulativeSavings.pkr}
          </p>
        </div>
        <div className="rounded-xl border border-accent/35 bg-accent-tint/60 p-2.5">
          <p className="text-[10px] font-medium text-accent-text">Total CO₂ Saved</p>
          <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-accent-text">
            {cumulativeSavings.co2.toFixed(1)} kg
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between pb-1.5">
        <p className="text-xs font-medium text-ink-muted">
          Completed Trips ({history.length})
        </p>
        {history.length > 0 && (
          <button
            type="button"
            onClick={() => setHistory([])}
            className="text-[11px] font-medium text-ink-muted hover:text-bad-text"
          >
            Clear
          </button>
        )}
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
        {history.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-strong bg-card p-5 text-center text-xs text-ink-muted">
            <Clock className="mx-auto mb-2 h-5 w-5 text-ink-muted/70" />
            <p className="font-medium text-ink">No trips logged yet</p>
            <p className="mt-1">
              Click &quot;Complete Trip Summary&quot; on any route to track your savings.
            </p>
          </div>
        ) : (
          history.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-border-main bg-card p-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate font-semibold text-ink">
                  {item.originName} → {item.destinationName}
                </p>
                <span className="shrink-0 rounded-full bg-elevated px-2 py-0.5 text-[10px] text-ink-muted">
                  {CONDITION_META[item.condition].shortLabel}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                {item.routeName} · {item.durationMins}m · Rs {item.farePkr}
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-ok-text">
                Saved Rs {item.savedPkr} · {item.co2SavedKg.toFixed(1)} kg CO₂
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-dvh w-full flex-col overflow-hidden bg-canvas text-ink transition-colors duration-200">
        <IntroSplash replayKey={replayKey} onComplete={handleIntroDone} />

        <TopNav
          stops={KARACHI_STOPS}
          originId={originId}
          destinationId={destinationId}
          activeFilter={activeFilter}
          condition={condition}
          hazardCount={hazards.length}
          onOriginChange={(id) => {
            setOriginId(id);
            const s = getStopById(id);
            if (s) setReportLocation({ lat: s.lat, lng: s.lng, label: s.name });
          }}
          onDestinationChange={setDestinationId}
          onSwap={handleSwap}
          onFilterChange={handleFilterChange}
          onConditionChange={setCondition}
          onReplayIntro={handleReplayIntro}
          onOpenReport={openReportAtOrigin}
          onOpenAlerts={() => {
            setAlertsOpen((prev) => !prev);
            setMobileTab('alerts');
          }}
        />

        {/* Main Split-Screen Workspace */}
        <main className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
          {/* Desktop 390px Left Organized Rail */}
          <aside
            aria-label="Route comparison panel"
            className="hidden h-full w-[390px] shrink-0 flex-col border-r border-border-main bg-panel lg:flex"
          >
            {/* Rail Tabs */}
            <div
              role="tablist"
              aria-label="Transit workspace tabs"
              className="grid shrink-0 grid-cols-4 border-b border-border-main px-3 pt-2"
            >
              {RAIL_TABS.map((t) => {
                const Icon = t.icon;
                const active = railTab === t.id;
                return (
                  <button
                    key={t.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setRailTab(t.id)}
                    className={`relative flex items-center justify-center gap-1 pb-2.5 pt-1 text-[11px] font-medium transition-colors ${
                      active ? 'text-accent-text' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                    {t.id === 'saved' && favorites.length > 0 && (
                      <span className="font-mono text-[10px] tabular-nums text-ok">
                        {favorites.length}
                      </span>
                    )}
                    {active && (
                      <motion.span
                        layoutId="rail-tab-indicator"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-accent"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex min-h-0 flex-1 flex-col p-3.5">
              {railTab === 'routes' && (
                <RouteComparator
                  comparison={comparison}
                  selectedRouteId={selectedRoute?.id ?? 'opt-brt'}
                  activeFilter={activeFilter}
                  isFavorite={isCurrentFavorite}
                  onSelectRoute={setSelectedRouteId}
                  onSwap={handleSwap}
                  onToggleFavorite={handleToggleFavorite}
                  onCompleteTrip={handleCompleteTrip}
                />
              )}
              {railTab === 'corridors' && renderCorridorsTab()}
              {railTab === 'saved' && renderSavedTab()}
              {railTab === 'history' && renderHistoryTab()}
            </div>
          </aside>

          {/* Fluid Interactive Karachi Map */}
          <div className="relative min-h-[340px] flex-1">
            <TransitMapClient
              stops={KARACHI_STOPS}
              corridors={KARACHI_CORRIDORS}
              selectedRoute={selectedRoute}
              highlightedCorridorId={highlightedCorridorId}
              activeFilter={activeFilter}
              condition={condition}
              hazards={hazards}
              originId={originId}
              destinationId={destinationId}
              pickPinMode={pickPinMode}
              onSelectStop={handleSelectStop}
              onPickLocation={handlePickLocation}
            />
            {!chatOpen && (
              <button
                type="button"
                onClick={() => setChatOpen(true)}
                aria-label="Open Safar Saathi AI Assistant"
                className="absolute bottom-3 left-3 z-[520] flex items-center gap-1.5 rounded-full border border-accent/70 bg-elevated/95 px-3.5 py-2 text-xs font-semibold text-ink shadow-lg backdrop-blur-md lg:hidden"
              >
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                <span>Ask AI (Urdu / EN)</span>
              </button>
            )}
          </div>

          {/* Mobile Bottom Sheet Preview */}
          <section
            aria-label="Mobile route sheet"
            className="z-20 max-h-[42vh] shrink-0 overflow-y-auto rounded-t-2xl border-t border-border-main bg-panel px-4 pt-2.5 pb-18 shadow-2xl lg:hidden"
          >
            <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-border-strong" aria-hidden="true" />
            {mobileTab === 'alerts' ? (
              <div className="space-y-2 pb-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base text-ink">
                    Active Alerts ({filteredHazards.length})
                  </h2>
                  <button
                    type="button"
                    onClick={openReportAtOrigin}
                    className="text-xs font-medium text-accent-text"
                  >
                    + Report
                  </button>
                </div>
                <div className="flex gap-1.5 pb-1">
                  {(['All', 'High', 'Medium', 'Low'] as SeverityFilter[]).map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverityFilter(sev)}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        severityFilter === sev
                          ? 'border-accent bg-accent-tint text-accent-text'
                          : 'border-border-main bg-card text-ink-muted'
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                </div>
                {filteredHazards.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl border border-border-main bg-card p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink">
                        {h.category} · {h.locationLabel || 'Karachi'}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          h.severity === 'High'
                            ? 'bg-bad-tint text-bad-text'
                            : h.severity === 'Medium'
                              ? 'bg-warn-tint text-warn-text'
                              : 'bg-accent-tint text-accent-text'
                        }`}
                      >
                        {h.severity}
                      </span>
                    </div>
                    <p className="mt-1 text-ink-muted">{h.aiSummary ?? h.note}</p>
                    <button
                      type="button"
                      onClick={() => handleConfirmHazard(h.id)}
                      className="mt-2 flex items-center gap-1 text-[11px] font-medium text-accent-text"
                    >
                      <ThumbsUp className="h-3 w-3" />
                      <span>Still active ({h.confirmations ?? 1})</span>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <RouteComparator
                comparison={comparison}
                selectedRouteId={selectedRoute?.id ?? 'opt-brt'}
                activeFilter={activeFilter}
                isFavorite={isCurrentFavorite}
                onSelectRoute={setSelectedRouteId}
                onSwap={handleSwap}
                onToggleFavorite={handleToggleFavorite}
                onCompleteTrip={handleCompleteTrip}
                compact
              />
            )}
          </section>

          {/* Desktop Alerts Slide-Over Drawer */}
          <AnimatePresence>
            {alertsOpen && (
              <motion.aside
                aria-label="Active hazard alerts"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                className="absolute top-3 right-3 z-[600] hidden max-h-[calc(100%-24px)] w-[348px] flex-col overflow-hidden rounded-2xl border border-border-main bg-card/95 shadow-2xl backdrop-blur-md lg:flex"
              >
                <div className="flex items-center justify-between border-b border-border-main px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-warn" />
                    <h2 className="font-display text-sm text-ink">
                      Active Hazards ({filteredHazards.length})
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAlertsOpen(false)}
                    aria-label="Close alerts panel"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-elevated hover:text-ink"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Severity Filter Pills */}
                <div className="flex items-center gap-1.5 border-b border-border-main px-3 py-2">
                  {(['All', 'High', 'Medium', 'Low'] as SeverityFilter[]).map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverityFilter(sev)}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                        severityFilter === sev
                          ? 'border-accent bg-accent-tint text-accent-text'
                          : 'border-border-main bg-elevated text-ink-muted hover:text-ink'
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                </div>

                <div className="flex-1 space-y-2 overflow-y-auto p-3">
                  {filteredHazards.map((h) => (
                    <div
                      key={h.id}
                      className="rounded-xl border border-border-main bg-panel p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-ink">{h.category}</span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              h.severity === 'High'
                                ? 'bg-bad-tint text-bad-text'
                                : h.severity === 'Medium'
                                  ? 'bg-warn-tint text-warn-text'
                                  : 'bg-accent-tint text-accent-text'
                            }`}
                          >
                            {h.severity}
                          </span>
                          {!h.isSeeded && (
                            <button
                              type="button"
                              onClick={() => handleDeleteUserHazard(h.id)}
                              aria-label={`Delete ${h.category} report`}
                              className="text-ink-muted hover:text-bad-text"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      {h.locationLabel && (
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-ink-muted">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span>{h.locationLabel}</span>
                        </p>
                      )}
                      <p className="mt-1.5 leading-relaxed text-ink">
                        {h.aiSummary ?? h.note}
                      </p>
                      <div className="mt-2 flex items-center justify-between border-t border-border-main/60 pt-1.5">
                        <span className="font-mono text-[10px] tabular-nums text-ink-muted">
                          {new Date(h.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleConfirmHazard(h.id)}
                          className="flex items-center gap-1 rounded-md border border-border-main bg-elevated px-2 py-0.5 text-[10px] font-medium text-accent-text transition-colors hover:border-accent"
                        >
                          <ThumbsUp className="h-3 w-3" />
                          <span className="tabular-nums">
                            Still active ({h.confirmations ?? 1})
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}
                  {filteredHazards.length === 0 && (
                    <p className="py-6 text-center text-xs text-ink-muted">
                      No {severityFilter.toLowerCase()} severity alerts active.
                    </p>
                  )}
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </main>

        {/* Desktop Bottom Live Marquee Ticker */}
        <LiveTicker
          corridors={KARACHI_CORRIDORS}
          hazards={hazards}
          condition={condition}
        />

        {/* Mobile 4-Tab Bottom Navigation Bar */}
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-0 z-[560] grid h-15 grid-cols-4 border-t border-border-main bg-panel/95 backdrop-blur-md lg:hidden"
        >
          <button
            type="button"
            onClick={() => {
              setMobileTab('map');
              setChatOpen(false);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              mobileTab === 'map' ? 'text-accent' : 'text-ink-muted'
            }`}
          >
            <MapIcon className="h-4 w-4" />
            <span>Map</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileTab('routes');
              setChatOpen(false);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              mobileTab === 'routes' ? 'text-accent' : 'text-ink-muted'
            }`}
          >
            <Compass className="h-4 w-4" />
            <span>Routes</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileTab('alerts');
              setChatOpen(false);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              mobileTab === 'alerts' ? 'text-accent' : 'text-ink-muted'
            }`}
          >
            <Bell className="h-4 w-4" />
            <span>Alerts</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileTab('report');
              openReportAtOrigin();
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              mobileTab === 'report' ? 'text-warn' : 'text-ink-muted'
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
            <span>Report</span>
          </button>
        </nav>

        {/* Floating AI Chat Assistant Drawer */}
        <ChatDrawer
          open={chatOpen}
          onToggleOpen={setChatOpen}
          messages={messages}
          onMessagesChange={setMessages}
          originId={originId}
          destinationId={destinationId}
          hazards={hazards}
          onApplyRoute={handleApplyAiRoute}
        />

        {/* Hazard / Photo Reporting Modal */}
        <ReportModal
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          location={reportLocation}
          onStartReposition={handleStartReposition}
          onSubmitHazard={handleAddHazard}
        />

        {/* Outro / Trip Summary Modal */}
        <OutroModal
          open={Boolean(outroRoute)}
          onClose={() => setOutroRoute(null)}
          onPlanAnother={handlePlanAnother}
          onReportFeedback={() => {
            setOutroRoute(null);
            openReportAtOrigin();
          }}
          onReplayIntro={handleReplayIntro}
          route={outroRoute}
          originName={comparison.origin.name.split('(')[0].trim()}
          destinationName={comparison.destination.name.split('(')[0].trim()}
          carBaselineFarePkr={comparison.carBaselineFarePkr}
          co2SavedKg={comparison.co2SavedKg}
          condition={condition}
        />
      </div>
    </MotionConfig>
  );
}
