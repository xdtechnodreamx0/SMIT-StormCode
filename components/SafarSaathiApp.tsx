'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Compass,
  Map as MapIcon,
  MapPin,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  KARACHI_CORRIDORS,
  KARACHI_STOPS,
  SEEDED_HAZARDS,
  compareRoutes,
  getStopById,
} from '@/data/karachi-routes';
import { STORAGE_KEYS, readStorage, writeStorage } from '@/lib/storage';
import type {
  ChatMessage,
  FilterMode,
  HazardReport,
  RouteOption,
  TransitMode,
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

  const [hazards, setHazards] = useState<HazardReport[]>(SEEDED_HAZARDS);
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

      const savedChat = readStorage<ChatMessage[]>(STORAGE_KEYS.chat, []);
      if (Array.isArray(savedChat)) {
        setMessages(savedChat);
      }

      setHydrated(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Persist trip selections
  useEffect(() => {
    if (!hydrated) return;
    writeStorage<SavedTripState>(STORAGE_KEYS.trip, {
      originId,
      destinationId,
      selectedRouteId,
    });
  }, [hydrated, originId, destinationId, selectedRouteId]);

  // Persist chat history
  useEffect(() => {
    if (!hydrated) return;
    writeStorage<ChatMessage[]>(STORAGE_KEYS.chat, messages.slice(-30));
  }, [hydrated, messages]);

  const comparison = useMemo(
    () => compareRoutes(originId, destinationId, hazards),
    [originId, destinationId, hazards]
  );

  const selectedRoute = useMemo(
    () =>
      comparison.options.find((o) => o.id === selectedRouteId) ??
      comparison.options[0] ??
      null,
    [comparison, selectedRouteId]
  );

  const handleSwap = useCallback(() => {
    setOriginId(destinationId);
    setDestinationId(originId);
  }, [originId, destinationId]);

  const handleSelectStop = useCallback(
    (stopId: string, role: 'origin' | 'destination') => {
      if (role === 'origin') {
        setOriginId(stopId);
      } else {
        setDestinationId(stopId);
      }
      const stop = getStopById(stopId);
      if (stop) {
        setReportLocation({ lat: stop.lat, lng: stop.lng, label: stop.name });
      }
    },
    []
  );

  const handleFilterChange = useCallback((filter: FilterMode) => {
    setActiveFilter(filter);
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
      if (mapped) {
        setSelectedRouteId(mapped);
      }
      setActiveFilter('All');
    },
    []
  );

  const handleAddHazard = useCallback((report: HazardReport) => {
    setHazards((prev) => {
      const next = [report, ...prev];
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
    setActiveFilter('All');
    const select = document.getElementById('origin-desktop') ?? document.getElementById('origin-mobile');
    select?.focus();
  }, []);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#0b1120] text-[#eef0ff]">
      <IntroSplash onComplete={handleIntroDone} />

      <TopNav
        stops={KARACHI_STOPS}
        originId={originId}
        destinationId={destinationId}
        activeFilter={activeFilter}
        hazardCount={hazards.length}
        onOriginChange={(id) => {
          setOriginId(id);
          const s = getStopById(id);
          if (s) setReportLocation({ lat: s.lat, lng: s.lng, label: s.name });
        }}
        onDestinationChange={setDestinationId}
        onSwap={handleSwap}
        onFilterChange={handleFilterChange}
        onOpenReport={openReportAtOrigin}
        onOpenAlerts={() => {
          setAlertsOpen((prev) => !prev);
          setMobileTab('alerts');
        }}
      />

      {/* Main Split-Screen Workspace */}
      <main className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Desktop 380px Left Comparator Rail */}
        <aside
          aria-label="Route comparison panel"
          className="hidden h-full w-[380px] shrink-0 flex-col border-r border-[#2a3040] bg-[#0e1525] p-4 lg:flex"
        >
          <RouteComparator
            comparison={comparison}
            selectedRouteId={selectedRoute?.id ?? 'opt-brt'}
            activeFilter={activeFilter}
            onSelectRoute={setSelectedRouteId}
            onSwap={handleSwap}
            onCompleteTrip={(option) => setOutroRoute(option)}
          />
        </aside>

        {/* Fluid Interactive Karachi Map */}
        <div className="relative min-h-[340px] flex-1">
          <TransitMapClient
            stops={KARACHI_STOPS}
            corridors={KARACHI_CORRIDORS}
            selectedRoute={selectedRoute}
            activeFilter={activeFilter}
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
              className="absolute bottom-3 left-3 z-[520] flex items-center gap-1.5 rounded-full border border-[#06b6d4]/70 bg-[#151b2b]/95 px-3.5 py-2 text-xs font-semibold text-[#eef0ff] shadow-[0_8px_20px_rgba(0,0,0,0.45)] backdrop-blur-md lg:hidden"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#06b6d4]" />
              <span>Ask AI (Urdu / EN)</span>
            </button>
          )}
        </div>

        {/* Mobile Bottom Sheet Preview (shows top routes on mobile without pushing horizontally) */}
        <section
          aria-label="Mobile route sheet"
          className="z-20 max-h-[42vh] shrink-0 overflow-y-auto rounded-t-2xl border-t border-[#2a3040] bg-[#0e1525] px-4 pt-2.5 pb-18 shadow-[0_-12px_32px_rgba(0,0,0,0.45)] lg:hidden"
        >
          <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-[#414658]" aria-hidden="true" />
          {mobileTab === 'alerts' ? (
            <div className="space-y-2 pb-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base text-[#eef0ff]">
                  Active Alerts ({hazards.length})
                </h2>
                <button
                  type="button"
                  onClick={openReportAtOrigin}
                  className="text-xs font-medium text-[#acedff]"
                >
                  + Report
                </button>
              </div>
              {hazards.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-[#2a3040] bg-[#111827] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#eef0ff]">
                      {h.category} · {h.locationLabel || 'Karachi'}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        h.severity === 'High'
                          ? 'bg-[#690005] text-[#ffdad6]'
                          : h.severity === 'Medium'
                            ? 'bg-[#4b2800] text-[#ffdcbf]'
                            : 'bg-[#003640] text-[#acedff]'
                      }`}
                    >
                      {h.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-[#a5abbf]">{h.aiSummary ?? h.note}</p>
                </div>
              ))}
            </div>
          ) : (
            <RouteComparator
              comparison={comparison}
              selectedRouteId={selectedRoute?.id ?? 'opt-brt'}
              activeFilter={activeFilter}
              onSelectRoute={(id) => {
                setSelectedRouteId(id);
              }}
              onSwap={handleSwap}
              onCompleteTrip={(option) => setOutroRoute(option)}
              compact
            />
          )}
        </section>

        {/* Desktop Alerts Slide-Over Drawer */}
        {alertsOpen && (
          <aside
            aria-label="Active hazard alerts"
            className="absolute top-3 right-3 z-[600] hidden max-h-[calc(100%-24px)] w-[340px] flex-col overflow-hidden rounded-2xl border border-[#2a3040] bg-[#111827]/95 shadow-[0_16px_48px_rgba(0,0,0,0.65)] backdrop-blur-md lg:flex"
          >
            <div className="flex items-center justify-between border-b border-[#2a3040] px-4 py-3">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#f59e0b]" />
                <h2 className="font-display text-sm text-[#eef0ff]">
                  Active Hazards ({hazards.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAlertsOpen(false)}
                aria-label="Close alerts panel"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#a5abbf] hover:bg-[#151b2b] hover:text-[#eef0ff]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {hazards.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-[#2a3040] bg-[#0e1525] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#eef0ff]">{h.category}</span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          h.severity === 'High'
                            ? 'bg-[#690005] text-[#ffdad6]'
                            : h.severity === 'Medium'
                              ? 'bg-[#4b2800] text-[#ffdcbf]'
                              : 'bg-[#003640] text-[#acedff]'
                        }`}
                      >
                        {h.severity}
                      </span>
                      {!h.isSeeded && (
                        <button
                          type="button"
                          onClick={() => handleDeleteUserHazard(h.id)}
                          aria-label={`Delete ${h.category} report`}
                          className="text-[#a5abbf] hover:text-[#ffdad6]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  {h.locationLabel && (
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-[#a5abbf]">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span>{h.locationLabel}</span>
                    </p>
                  )}
                  <p className="mt-1.5 leading-relaxed text-[#eef0ff]/85">
                    {h.aiSummary ?? h.note}
                  </p>
                </div>
              ))}
            </div>
          </aside>
        )}
      </main>

      {/* Desktop Bottom Live Marquee Ticker */}
      <LiveTicker corridors={KARACHI_CORRIDORS} hazards={hazards} />

      {/* Mobile 4-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-[560] grid h-15 grid-cols-4 border-t border-[#2a3040] bg-[#0e1525]/95 backdrop-blur-md lg:hidden"
      >
        <button
          type="button"
          onClick={() => {
            setMobileTab('map');
            setChatOpen(false);
          }}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            mobileTab === 'map' ? 'text-[#06b6d4]' : 'text-[#a5abbf]'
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
            mobileTab === 'routes' ? 'text-[#06b6d4]' : 'text-[#a5abbf]'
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
            mobileTab === 'alerts' ? 'text-[#06b6d4]' : 'text-[#a5abbf]'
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
            mobileTab === 'report' ? 'text-[#f59e0b]' : 'text-[#a5abbf]'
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
        route={outroRoute}
        carBaselineFarePkr={comparison.carBaselineFarePkr}
        co2SavedKg={comparison.co2SavedKg}
      />
    </div>
  );
}
