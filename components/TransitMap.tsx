'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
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
import { Crosshair, MapPin } from 'lucide-react';
import type {
  FilterMode,
  HazardReport,
  RouteOption,
  TransitCorridor,
  TransitStop,
} from '@/types/transit';

export interface TransitMapProps {
  stops: TransitStop[];
  corridors: TransitCorridor[];
  selectedRoute: RouteOption | null;
  activeFilter: FilterMode;
  hazards: HazardReport[];
  originId: string;
  destinationId: string;
  pickPinMode: boolean;
  onSelectStop: (stopId: string, role: 'origin' | 'destination') => void;
  onPickLocation: (lat: number, lng: number) => void;
}

const CARTO_KEY = process.env.NEXT_PUBLIC_CARTO_API_KEY?.trim() || '';
const TILE_URL = CARTO_KEY
  ? `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=${CARTO_KEY}`
  : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTR = CARTO_KEY
  ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attribution/">CARTO</a>'
  : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function stopIcon(color: string, active: boolean, isVenue?: boolean) {
  const size = active ? 18 : isVenue ? 16 : 12;
  const ring = isVenue ? '#f59e0b' : color;
  return L.divIcon({
    className: 'safar-stop-marker',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:#0b1120;border:${
      active ? 3 : 2.5
    }px solid ${ring};box-shadow:0 0 ${active ? 16 : isVenue ? 10 : 5}px ${ring};transition:transform 150ms ease;"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function hazardIcon(severity: HazardReport['severity']) {
  const color =
    severity === 'High' ? '#ef4444' : severity === 'Medium' ? '#f59e0b' : '#06b6d4';
  return L.divIcon({
    className: 'safar-hazard-marker',
    html: `<div style="width:22px;height:22px;border-radius:9999px;background:${color};border:2px solid #0b1120;display:flex;align-items:center;justify-content:center;color:#0b1120;font-weight:700;font-size:12px;line-height:1;box-shadow:0 0 14px ${color};">!</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function routeColorFor(mode: RouteOption['mode'] | undefined): string {
  switch (mode) {
    case 'PeoplesBus':
      return '#10b981';
    case 'Rickshaw':
      return '#f59e0b';
    case 'RideHail':
      return '#38bdf8';
    default:
      return '#06b6d4';
  }
}

function FitRouteBounds({ coordinates }: { coordinates: [number, number][] }) {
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
        padding: [42, 42],
        maxZoom: 14,
      });
    }
  }, [map, coordinates]);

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
    activeFilter,
    hazards,
    originId,
    destinationId,
    pickPinMode,
    onSelectStop,
    onPickLocation,
  } = props;

  const activeCoords = selectedRoute?.coordinates ?? [];
  const highlightColor = routeColorFor(selectedRoute?.mode);

  return (
    <div
      className={`relative h-full min-h-[340px] w-full bg-[#0b1120] ${
        pickPinMode ? 'cursor-crosshair' : ''
      }`}
      data-testid="transit-map"
    >
      <MapContainer
        center={[24.895, 67.048]}
        zoom={12}
        className="h-full min-h-[340px] w-full bg-[#0b1120]"
        zoomControl={false}
      >
        <ZoomControl position="topright" />
        <TileLayer
          url={TILE_URL}
          attribution={TILE_ATTR}
          className={CARTO_KEY ? '' : 'safar-dark-tiles'}
        />
        <MapClickPicker enabled={pickPinMode} onPick={onPickLocation} />
        <FitRouteBounds coordinates={activeCoords} />

        {/* Pre-seeded background city corridors */}
        {corridors.map((c) => {
          const isMatched =
            selectedRoute?.corridorIds.includes(c.id) ||
            (activeFilter !== 'All' && corridorMatchesFilter(c, activeFilter));
          const isVisible = activeFilter === 'All' || corridorMatchesFilter(c, activeFilter) || selectedRoute?.corridorIds.includes(c.id);
          return (
            <Polyline
              key={c.id}
              positions={c.polyline}
              pathOptions={{
                color: c.color,
                weight: isMatched ? 3.5 : 2.5,
                opacity: isMatched ? 0.72 : isVisible ? 0.34 : 0.14,
                dashArray: c.mode === 'PeoplesBus' ? '6 8' : undefined,
              }}
            />
          );
        })}

        {/* Active highlighted route glow + core */}
        {activeCoords.length >= 2 && (
          <>
            <Polyline
              positions={activeCoords}
              pathOptions={{
                color: highlightColor,
                weight: 12,
                opacity: 0.22,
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
          </>
        )}

        {/* Stops rendered with zero-PNG L.divIcon */}
        {stops.map((s) => {
          const isOrigin = s.id === originId;
          const isDest = s.id === destinationId;
          const isEnd = isOrigin || isDest;
          const color = isOrigin ? '#06b6d4' : isDest ? '#10b981' : '#64748b';

          return (
            <Marker
              key={s.id}
              position={[s.lat, s.lng]}
              icon={stopIcon(color, isEnd, s.isVenue)}
            >
              <Popup>
                <div className="min-w-[190px] space-y-2 p-0.5 text-xs">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-[#eef0ff]">{s.name}</p>
                      {s.isVenue && (
                        <span className="text-[11px] font-medium text-[#f59e0b]">Venue</span>
                      )}
                    </div>
                    <p className="mt-0.5 font-urdu text-sm leading-relaxed text-[#a5abbf]" dir="rtl">
                      {s.urduName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#a5abbf]">{s.area}</p>
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectStop(s.id, 'origin')}
                      className="flex-1 rounded-md bg-[#003640] px-2.5 py-1.5 text-xs font-medium text-[#acedff] transition-colors hover:bg-[#06b6d4] hover:text-[#001f26]"
                    >
                      Set Start
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectStop(s.id, 'destination')}
                      className="flex-1 rounded-md bg-[#003824] px-2.5 py-1.5 text-xs font-medium text-[#6ffbbe] transition-colors hover:bg-[#10b981] hover:text-[#002113]"
                    >
                      Set End
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Seeded + user-submitted hazard pins */}
        {hazards.map((h) => (
          <Marker
            key={h.id}
            position={[h.lat, h.lng]}
            icon={hazardIcon(h.severity)}
          >
            <Popup>
              <div className="max-w-[230px] space-y-1.5 p-0.5 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-[#eef0ff]">{h.category}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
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
                {h.locationLabel && (
                  <p className="flex items-center gap-1 text-xs text-[#a5abbf]">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span>{h.locationLabel}</span>
                  </p>
                )}
                {h.photoThumbDataUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={h.photoThumbDataUrl}
                    alt={`${h.category} hazard report`}
                    className="my-1.5 h-24 w-full rounded-lg border border-[#2a3040] object-cover"
                  />
                )}
                <p className="leading-relaxed text-[#eef0ff]/90">{h.aiSummary ?? h.note}</p>
                {h.note && h.aiSummary && h.note !== h.aiSummary && (
                  <p className="border-t border-[#2a3040] pt-1 text-xs text-[#a5abbf]">
                    Note: {h.note}
                  </p>
                )}
                <p className="font-mono text-[11px] tabular-nums text-[#a5abbf]">
                  {new Date(h.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  {h.isSeeded ? ' · Seeded alert' : ' · Saved locally'}
                </p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Pick-pin mode banner */}
      {pickPinMode && (
        <div className="pointer-events-none absolute top-3 left-1/2 z-[500] flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#06b6d4] bg-[#003640]/95 px-4 py-2 text-xs font-medium text-[#acedff] shadow-lg backdrop-blur-sm">
          <Crosshair className="h-3.5 w-3.5" />
          <span>Click anywhere on the map to reposition hazard pin</span>
        </div>
      )}

      {/* Compact legend overlay (desktop bottom-left of map) */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[450] hidden items-center gap-4 rounded-xl border border-[#2a3040] bg-[#111827]/90 px-3.5 py-2 text-xs text-[#a5abbf] backdrop-blur-sm sm:flex">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-[#06b6d4]" />
          BRT Green Line
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-[#10b981]" />
          Peoples Bus
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-[#f59e0b]" />
          Orange Feeder
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]" />
          Hazard Pin
        </span>
      </div>
    </div>
  );
}
