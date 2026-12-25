'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  Popup,
  Polyline,
  TileLayer,
  ZoomControl,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import {
  AlertTriangle,
  Crosshair,
  LocateFixed,
  MapPin,
  Navigation2,
  Star,
} from 'lucide-react';
import type {
  ConditionMode,
  FilterMode,
  HazardReport,
  RouteOption,
  TransitCorridor,
  TransitStop,
} from '@/types/transit';
import { WeatherOverlay } from './WeatherOverlay';

export interface TransitMapProps {
  stops: TransitStop[];
  corridors: TransitCorridor[];
  selectedRoute: RouteOption | null;
  highlightedCorridorId?: string | null;
  activeFilter: FilterMode;
  condition: ConditionMode;
  hazards: HazardReport[];
  originId: string;
  destinationId: string;
  pickPinMode: boolean;
  onSelectStop: (stopId: string, role: 'origin' | 'destination') => void;
  onPickLocation: (lat: number, lng: number) => void;
}

const CARTO_KEY = process.env.NEXT_PUBLIC_CARTO_API_KEY?.trim() || '';

function getTileConfig(condition: ConditionMode): { url: string; className: string; attr: string } {
  if (CARTO_KEY) {
    const style = condition === 'day' ? 'light_all' : 'dark_all';
    return {
      url: `https://{s}.basemaps.cartocdn.com/${style}/{z}/{x}/{y}{r}.png?key=${CARTO_KEY}`,
      className:
        condition === 'rain'
          ? 'safar-carto-rain'
          : condition === 'rush'
            ? 'safar-carto-rush'
            : '',
      attr: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attribution/">CARTO</a>',
    };
  }
  return {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    className: 'safar-osm-tiles',
    attr: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  };
}

function stopIcon(color: string, active: boolean, isDay: boolean, isVenue?: boolean) {
  const size = active ? 18 : isVenue ? 16 : 12;
  const ring = isVenue ? '#f59e0b' : color;
  const fill = isDay ? '#ffffff' : '#0b1120';
  return L.divIcon({
    className: 'safar-stop-marker',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${fill};border:${
      active ? 3 : 2.5
    }px solid ${ring};box-shadow:0 0 ${active ? 16 : isVenue ? 10 : 5}px ${ring};transition:transform 150ms ease;"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function hazardIcon(severity: HazardReport['severity'], isDay: boolean) {
  const color =
    severity === 'High' ? '#ef4444' : severity === 'Medium' ? '#f59e0b' : '#06b6d4';
  const border = isDay ? '#ffffff' : '#0b1120';
  const pulse =
    severity === 'High'
      ? `<span class="safar-hazard-pulse" style="position:absolute;inset:-4px;border-radius:9999px;border:2px solid ${color};pointer-events:none;"></span>`
      : '';
  return L.divIcon({
    className: 'safar-hazard-marker',
    html: `<div style="position:relative;width:22px;height:22px;display:flex;align-items:center;justify-content:center;">${pulse}<div style="position:relative;z-index:2;width:22px;height:22px;border-radius:9999px;background:${color};border:2px solid ${border};display:flex;align-items:center;justify-content:center;color:${
      isDay ? '#ffffff' : '#0b1120'
    };font-weight:700;font-size:12px;line-height:1;box-shadow:0 0 14px ${color};">!</div></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function routeColorFor(mode: RouteOption['mode'] | undefined, isDay: boolean): string {
  switch (mode) {
    case 'PeoplesBus':
      return isDay ? '#059669' : '#10b981';
    case 'Rickshaw':
      return isDay ? '#d97706' : '#f59e0b';
    case 'RideHail':
      return isDay ? '#0284c7' : '#38bdf8';
    default:
      return isDay ? '#0284c7' : '#06b6d4';
  }
}

function FitRouteBounds({
  coordinates,
  fitTrigger,
  jumpTarget,
}: {
  coordinates: [number, number][];
  fitTrigger: number;
  jumpTarget: { lat: number; lng: number; zoom: number; seq: number } | null;
}) {
  const map = useMap();

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      map.invalidateSize();
    });
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 260);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [map]);

  useEffect(() => {
    if (coordinates.length >= 2) {
      map.fitBounds(L.latLngBounds(coordinates), {
        padding: [48, 48],
        maxZoom: 14,
      });
    }
  }, [map, coordinates, fitTrigger]);

  useEffect(() => {
    if (jumpTarget) {
      map.flyTo([jumpTarget.lat, jumpTarget.lng], jumpTarget.zoom, { duration: 0.7 });
    }
  }, [map, jumpTarget]);

  return null;
}

/**
 * Animates a single live transit vehicle marker smoothly along the active route polyline
 * directly on the Leaflet marker instance (no React re-renders at 60Hz).
 */
function LiveVehicleMarker({
  coordinates,
  color,
  enabled,
}: {
  coordinates: [number, number][];
  color: string;
  enabled: boolean;
}) {
  const map = useMap();
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!enabled || coordinates.length < 2) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    const icon = L.divIcon({
      className: 'safar-live-vehicle',
      html: `<div class="safar-live-bus" style="width:16px;height:16px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;box-shadow:0 0 12px ${color};"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });

    const marker = L.marker(coordinates[0], { icon, interactive: false, zIndexOffset: 500 }).addTo(map);
    markerRef.current = marker;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      const midIdx = Math.floor(coordinates.length / 2);
      marker.setLatLng(coordinates[midIdx]);
      return () => {
        marker.remove();
        markerRef.current = null;
      };
    }

    // Build cumulative segment lengths for constant-speed travel
    const segLens: number[] = [0];
    let totalLen = 0;
    for (let i = 0; i < coordinates.length - 1; i++) {
      const d = Math.hypot(
        coordinates[i + 1][0] - coordinates[i][0],
        coordinates[i + 1][1] - coordinates[i][1]
      );
      totalLen += d;
      segLens.push(totalLen);
    }

    const cycleMs = 9600;
    const stepMs = 160;
    let elapsed = 0;

    const timer = window.setInterval(() => {
      elapsed = (elapsed + stepMs) % cycleMs;
      const t = elapsed / cycleMs;
      const target = t * totalLen;

      if (totalLen > 0) {
        let seg = 0;
        while (seg < segLens.length - 2 && segLens[seg + 1] < target) seg += 1;
        const localLen = segLens[seg + 1] - segLens[seg] || 1;
        const ratio = Math.max(0, Math.min(1, (target - segLens[seg]) / localLen));
        const lat = coordinates[seg][0] + (coordinates[seg + 1][0] - coordinates[seg][0]) * ratio;
        const lng = coordinates[seg][1] + (coordinates[seg + 1][1] - coordinates[seg][1]) * ratio;
        marker.setLatLng([lat, lng]);
      }
    }, stepMs);

    return () => {
      window.clearInterval(timer);
      marker.remove();
      markerRef.current = null;
    };
  }, [map, coordinates, color, enabled]);

  return null;
}

function MapClickPicker({
  enabled,
  onPick,
}: {
  enabled: boolean;
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      if (enabled) {
        onPick(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
      }
    },
  });
  return null;
}

function corridorMatchesFilter(corridor: TransitCorridor, filter: FilterMode): boolean {
  if (filter === 'All') return true;
  if (filter === 'BRT') return corridor.mode === 'BRT';
  if (filter === 'PeoplesBus') return corridor.mode === 'PeoplesBus';
  return false;
}

export default function TransitMap(props: TransitMapProps) {
  const {
    stops,
    corridors,
    selectedRoute,
    highlightedCorridorId,
    activeFilter,
    condition,
    hazards,
    originId,
    destinationId,
    pickPinMode,
    onSelectStop,
    onPickLocation,
  } = props;

  const [showHazards, setShowHazards] = useState(true);
  const [showLiveBus, setShowLiveBus] = useState(true);
  const [fitTrigger, setFitTrigger] = useState(0);
  const [jumpTarget, setJumpTarget] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    seq: number;
  } | null>(null);

  const isDay = condition === 'day';
  const tileConfig = getTileConfig(condition);
  const activeCoords = selectedRoute?.coordinates ?? [];
  const highlightColor = routeColorFor(selectedRoute?.mode, isDay);

  return (
    <div
      className={`relative h-full min-h-[340px] w-full bg-canvas ${
        pickPinMode ? 'cursor-crosshair' : ''
      }`}
      data-testid="transit-map"
    >
      <MapContainer
        center={[24.895, 67.048]}
        zoom={12}
        className="h-full min-h-[340px] w-full bg-canvas"
        zoomControl={false}
      >
        <ZoomControl position="topright" />
        <TileLayer
          key={tileConfig.url}
          url={tileConfig.url}
          attribution={tileConfig.attr}
          className={tileConfig.className}
        />
        <MapClickPicker enabled={pickPinMode} onPick={onPickLocation} />
        <FitRouteBounds
          coordinates={activeCoords}
          fitTrigger={fitTrigger}
          jumpTarget={jumpTarget}
        />
        <LiveVehicleMarker
          coordinates={activeCoords}
          color={highlightColor}
          enabled={showLiveBus}
        />

        {/* Pre-seeded background city corridors */}
        {corridors.map((c) => {
          const isExplicit = highlightedCorridorId === c.id;
          const isMatched =
            isExplicit ||
            selectedRoute?.corridorIds.includes(c.id) ||
            (activeFilter !== 'All' && corridorMatchesFilter(c, activeFilter));
          const isVisible =
            activeFilter === 'All' ||
            corridorMatchesFilter(c, activeFilter) ||
            selectedRoute?.corridorIds.includes(c.id) ||
            isExplicit;
          return (
            <Polyline
              key={c.id}
              positions={c.polyline}
              pathOptions={{
                color: c.color,
                weight: isExplicit ? 5 : isMatched ? 3.5 : 2.5,
                opacity: isExplicit ? 0.95 : isMatched ? 0.72 : isVisible ? 0.34 : 0.14,
                dashArray: c.mode === 'PeoplesBus' ? '6 8' : undefined,
              }}
            />
          );
        })}

        {/* Active highlighted route glow + animated dashed flow */}
        {activeCoords.length >= 2 && (
          <>
            <Polyline
              positions={activeCoords}
              pathOptions={{
                color: highlightColor,
                weight: 13,
                opacity: isDay ? 0.18 : 0.24,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
            <Polyline
              positions={activeCoords}
              pathOptions={{
                color: highlightColor,
                weight: 4,
                opacity: 0.96,
                dashArray:
                  selectedRoute?.mode === 'Rickshaw' || selectedRoute?.mode === 'RideHail'
                    ? '7 7'
                    : undefined,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
            <Polyline
              positions={activeCoords}
              pathOptions={{
                color: '#ffffff',
                weight: 2,
                opacity: isDay ? 0.8 : 0.65,
                dashArray: '6 18',
                className: 'safar-active-flow',
              }}
            />
          </>
        )}

        {/* Stops rendered with zero-PNG L.divIcon */}
        {stops.map((s) => {
          const isOrigin = s.id === originId;
          const isDest = s.id === destinationId;
          const isEnd = isOrigin || isDest;
          const color = isOrigin ? (isDay ? '#0284c7' : '#06b6d4') : isDest ? '#10b981' : '#64748b';

          return (
            <Marker
              key={`${s.id}-${condition}`}
              position={[s.lat, s.lng]}
              icon={stopIcon(color, isEnd, isDay, s.isVenue)}
            >
              <Popup>
                <div className="min-w-[190px] space-y-2 p-0.5 text-xs">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-ink">{s.name}</p>
                      {s.isVenue && (
                        <span className="text-[11px] font-medium text-warn">Venue ★</span>
                      )}
                    </div>
                    <p className="mt-0.5 font-urdu text-sm leading-relaxed text-ink-muted" dir="rtl">
                      {s.urduName}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">{s.area}</p>
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectStop(s.id, 'origin')}
                      className="flex-1 rounded-md bg-accent-tint px-2.5 py-1.5 text-xs font-medium text-accent-text transition-colors hover:bg-accent hover:text-accent-ink"
                    >
                      Set Start
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectStop(s.id, 'destination')}
                      className="flex-1 rounded-md bg-ok-tint px-2.5 py-1.5 text-xs font-medium text-ok-text transition-colors hover:bg-ok hover:text-canvas"
                    >
                      Set End
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Seeded + user-submitted hazard pins with pulse on High severity */}
        {showHazards &&
          hazards.map((h) => (
            <Marker
              key={`${h.id}-${condition}`}
              position={[h.lat, h.lng]}
              icon={hazardIcon(h.severity, isDay)}
            >
              <Popup>
                <div className="max-w-[230px] space-y-1.5 p-0.5 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-ink">{h.category}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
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
                  {h.locationLabel && (
                    <p className="flex items-center gap-1 text-xs text-ink-muted">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span>{h.locationLabel}</span>
                    </p>
                  )}
                  {h.photoThumbDataUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={h.photoThumbDataUrl}
                      alt={`${h.category} hazard report`}
                      className="my-1.5 h-24 w-full rounded-lg border border-border-main object-cover"
                    />
                  )}
                  <p className="leading-relaxed text-ink">{h.aiSummary ?? h.note}</p>
                  {h.note && h.aiSummary && h.note !== h.aiSummary && (
                    <p className="border-t border-border-main pt-1 text-xs text-ink-muted">
                      Note: {h.note}
                    </p>
                  )}
                  <p className="font-mono text-[11px] tabular-nums text-ink-muted">
                    {new Date(h.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {h.confirmations ? ` · ${h.confirmations} confirmed` : ''}
                  </p>
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>

      {/* Dynamic Atmospheric Overlay (Monsoon rain / Rush amber dusk / Day sheen) */}
      <WeatherOverlay condition={condition} />

      {/* Floating Map Toolbar (top-left) */}
      <div className="absolute top-3 left-3 z-[470] flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setFitTrigger((t) => t + 1)}
          title="Fit selected route in view"
          className="flex items-center gap-1.5 rounded-lg border border-border-main bg-panel/90 px-2.5 py-1.5 text-[11px] font-medium text-ink shadow-md backdrop-blur-sm transition-colors hover:border-accent hover:text-accent-text"
        >
          <LocateFixed className="h-3.5 w-3.5 text-accent" />
          <span className="hidden sm:inline">Fit Route</span>
        </button>
        <button
          type="button"
          onClick={() =>
            setJumpTarget({ lat: 24.9753, lng: 67.0258, zoom: 14, seq: Date.now() })
          }
          title="Jump to Naya Nazimabad IT Park Venue"
          className="flex items-center gap-1.5 rounded-lg border border-border-main bg-panel/90 px-2.5 py-1.5 text-[11px] font-medium text-ink shadow-md backdrop-blur-sm transition-colors hover:border-warn hover:text-warn-text"
        >
          <Star className="h-3.5 w-3.5 text-warn" />
          <span className="hidden sm:inline">IT Park Venue</span>
        </button>
        <button
          type="button"
          aria-pressed={showHazards}
          onClick={() => setShowHazards((v) => !v)}
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium shadow-md backdrop-blur-sm transition-colors ${
            showHazards
              ? 'border-bad/45 bg-bad-tint/85 text-bad-text'
              : 'border-border-main bg-panel/90 text-ink-muted'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Hazards</span>
        </button>
        <button
          type="button"
          aria-pressed={showLiveBus}
          onClick={() => setShowLiveBus((v) => !v)}
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium shadow-md backdrop-blur-sm transition-colors ${
            showLiveBus
              ? 'border-accent/45 bg-accent-tint/90 text-accent-text'
              : 'border-border-main bg-panel/90 text-ink-muted'
          }`}
        >
          <Navigation2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Live Bus</span>
        </button>
      </div>

      {/* Pick-pin mode banner */}
      {pickPinMode && (
        <div className="pointer-events-none absolute top-14 left-1/2 z-[500] flex -translate-x-1/2 items-center gap-2 rounded-full border border-accent bg-accent-tint/95 px-4 py-2 text-xs font-medium text-accent-text shadow-lg backdrop-blur-sm">
          <Crosshair className="h-3.5 w-3.5" />
          <span>Click anywhere on the map to reposition hazard pin</span>
        </div>
      )}

      {/* Compact legend overlay (desktop bottom-left of map) */}
      <div className="safar-card-3d pointer-events-none absolute bottom-3 left-3 z-[450] hidden items-center gap-4 rounded-xl border border-border-main bg-panel/90 px-3.5 py-2 text-xs text-ink-muted backdrop-blur-sm sm:flex">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-accent" />
          BRT Green Line
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-ok" />
          Peoples Bus
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-warn" />
          Orange Feeder
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-bad" />
          Hazard Pin
        </span>
      </div>
    </div>
  );
}
