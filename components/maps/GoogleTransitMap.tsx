'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  ColorScheme,
  Map as GoogleMap,
  type MapMouseEvent,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  Crosshair,
  Layers,
  LocateFixed,
  MapPin,
  Maximize2,
  Navigation,
  Satellite,
  TrainFront,
} from 'lucide-react';
import {
  isMapsQuotaError,
  isNearKarachi,
  recommendNearbyKarachiStations,
  triggerMapsQuotaBanner,
} from '@/lib/maps-utils';
import type {
  ComputedLiveRoute,
  ConditionMode,
  HazardReport,
  LiveRouteStep,
  MapPlaceDetails,
  NearbyStationItem,
  RouteWaypoint,
  TransitCorridor,
  TransitStop,
  TravelModeOption,
} from '@/types/transit';
import { WeatherOverlay } from '../WeatherOverlay';
import {
  fetchNearbyTransitStations,
  lookupPlaceAtCoordinates,
} from './place-helpers';

const KARACHI_CENTER = { lat: 24.895, lng: 67.048 };

type ComputeRoutesPromise = ReturnType<
  typeof google.maps.routes.Route.computeRoutes
>;

function parseLatLngPoint(pt: unknown): { lat: number; lng: number } | null {
  if (!pt || typeof pt !== 'object') return null;
  const record = pt as { lat?: number | (() => number); lng?: number | (() => number) };
  const lat = typeof record.lat === 'function' ? record.lat() : Number(record.lat);
  const lng = typeof record.lng === 'function' ? record.lng() : Number(record.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

function parseDurationMillis(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const match = val.match(/^([\d.]+)s$/);
    if (match) return Math.round(Number(match[1]) * 1000);
  }
  return 0;
}

function extractRouteSteps(route: unknown): LiveRouteStep[] {
  const steps: LiveRouteStep[] = [];
  const legs = (route as { legs?: Array<{ steps?: Array<Record<string, unknown>> }> })?.legs;
  if (!Array.isArray(legs)) return steps;

  for (const leg of legs) {
    if (!Array.isArray(leg.steps)) continue;
    for (const s of leg.steps) {
      const navInst = s.navigationInstruction as
        | { instructions?: string; maneuver?: string }
        | undefined;
      const instruction =
        navInst?.instructions?.trim() ||
        (typeof s.instructions === 'string' ? s.instructions.trim() : '') ||
        'Continue along route';
      const distanceMeters =
        typeof s.distanceMeters === 'number' ? s.distanceMeters : 0;
      const durationMillis =
        parseDurationMillis(s.durationMillis) ||
        parseDurationMillis(s.staticDuration) ||
        0;
      steps.push({
        instruction,
        distanceMeters,
        durationMillis,
        maneuver: navInst?.maneuver,
      });
    }
  }
  return steps;
}

function serializePoint(wp: RouteWaypoint | null): string {
  if (!wp) return '';
  return `${wp.lat.toFixed(5)},${wp.lng.toFixed(5)}`;
}

function getVehiclePosition(
  path: Array<{ lat: number; lng: number }>,
  progress: number
): { lat: number; lng: number } | null {
  if (path.length === 0) return null;
  if (path.length === 1) return path[0];
  const clamped = Math.max(0, Math.min(1, progress));
  const exactIdx = clamped * (path.length - 1);
  const lo = Math.floor(exactIdx);
  const hi = Math.min(path.length - 1, lo + 1);
  const frac = exactIdx - lo;
  return {
    lat: path[lo].lat + (path[hi].lat - path[lo].lat) * frac,
    lng: path[lo].lng + (path[hi].lng - path[lo].lng) * frac,
  };
}

interface RouteLayerProps {
  origin: RouteWaypoint | null;
  destination: RouteWaypoint | null;
  waypoints: RouteWaypoint[];
  travelMode: TravelModeOption;
  onRouteComputed: (route: ComputedLiveRoute | null) => void;
  onRouteLoading: (loading: boolean) => void;
  onRouteError: (error: string | null) => void;
}

function RouteLayer({
  origin,
  destination,
  waypoints,
  travelMode,
  onRouteComputed,
  onRouteLoading,
  onRouteError,
}: RouteLayerProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ComputeRoutesPromise;
  } | null>(null);

  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const waypointsRef = useRef(waypoints);
  const onComputedRef = useRef(onRouteComputed);
  const onLoadingRef = useRef(onRouteLoading);
  const onErrorRef = useRef(onRouteError);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    waypointsRef.current = waypoints;
    onComputedRef.current = onRouteComputed;
    onLoadingRef.current = onRouteLoading;
    onErrorRef.current = onRouteError;
  });

  const originKey = serializePoint(origin);
  const destKey = serializePoint(destination);
  const wpKey = waypoints.map((w) => serializePoint(w)).filter(Boolean).join('|');

  useEffect(() => {
    if (!originKey || !destKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onComputedRef.current(null);
      onErrorRef.current(null);
      onLoadingRef.current(false);
      return;
    }

    if (!routesLib || !map) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      onLoadingRef.current(false);
      return;
    }

    const requestKey = `${originKey}->${wpKey}->${destKey}:${travelMode}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      onLoadingRef.current(false);
      return;
    }

    let cancelled = false;
    let activePromise: ComputeRoutesPromise;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const curOrigin = originRef.current;
      const curDest = destinationRef.current;
      if (!curOrigin || !curDest) return;

      const intermediates = waypointsRef.current
        .filter((wp) => Number.isFinite(wp.lat) && Number.isFinite(wp.lng))
        .map((wp) => ({ location: { lat: wp.lat, lng: wp.lng } }));

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: { lat: curOrigin.lat, lng: curOrigin.lng },
        destination: { lat: curDest.lat, lng: curDest.lng },
        ...(intermediates.length > 0 && travelMode !== 'TRANSIT'
          ? { intermediates }
          : {}),
        travelMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onErrorRef.current(null);
    onLoadingRef.current(true);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onLoadingRef.current(false);

        if (!routes || routes.length === 0) {
          onComputedRef.current(null);
          onErrorRef.current(
            travelMode === 'TRANSIT'
              ? 'No transit route found between these points. Try Drive or Walk.'
              : 'No route found between these locations.'
          );
          return;
        }

        const primaryRoute = routes[0];
        const strokeColor =
          travelMode === 'WALKING'
            ? '#10b981'
            : travelMode === 'BICYCLING'
              ? '#f59e0b'
              : travelMode === 'TRANSIT'
                ? '#06b6d4'
                : '#38bdf8';

        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor,
            strokeWeight: travelMode === 'WALKING' ? 5 : 6,
            strokeOpacity: 0.92,
            zIndex: 20,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 72);
        }

        const rawPath = (primaryRoute as { path?: unknown[] }).path;
        const parsedPath: Array<{ lat: number; lng: number }> = [];
        if (Array.isArray(rawPath)) {
          for (const pt of rawPath) {
            const parsed = parseLatLngPoint(pt);
            if (parsed) parsedPath.push(parsed);
          }
        }
        if (parsedPath.length === 0 && originRef.current && destinationRef.current) {
          parsedPath.push(
            { lat: originRef.current.lat, lng: originRef.current.lng },
            ...waypointsRef.current.map((w) => ({ lat: w.lat, lng: w.lng })),
            { lat: destinationRef.current.lat, lng: destinationRef.current.lng }
          );
        }

        const computed: ComputedLiveRoute = {
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
          travelMode,
          path: parsedPath,
          steps: extractRouteSteps(primaryRoute),
          legCount: Math.max(1, waypointsRef.current.length + 1),
        };
        onComputedRef.current(computed);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onLoadingRef.current(false);
        onComputedRef.current(null);
        if (isMapsQuotaError(err)) {
          triggerMapsQuotaBanner();
          onErrorRef.current(
            'Google Maps quota limit reached. Please retry after updating your key.'
          );
        } else {
          onErrorRef.current(
            travelMode === 'TRANSIT'
              ? 'Transit directions unavailable here. Switch to Drive, Walk, or Bike.'
              : 'Could not calculate a route between these locations.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey, wpKey, travelMode]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

interface CorridorLayerProps {
  corridors: TransitCorridor[];
  visible: boolean;
  highlightedCorridorId: string | null;
}

function CorridorLayer({
  corridors,
  visible,
  highlightedCorridorId,
}: CorridorLayerProps) {
  const map = useMap();
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    if (!map || !visible) return;

    const created = corridors.map((c) => {
      const highlighted = highlightedCorridorId === c.id;
      const dimmed = Boolean(highlightedCorridorId) && !highlighted;
      return new google.maps.Polyline({
        path: c.polyline.map(([lat, lng]) => ({ lat, lng })),
        strokeColor: c.color,
        strokeOpacity: dimmed ? 0.16 : highlighted ? 0.96 : 0.45,
        strokeWeight: highlighted ? 6 : 3,
        geodesic: true,
        zIndex: highlighted ? 12 : 4,
        map,
      });
    });

    polylinesRef.current = created;

    return () => {
      created.forEach((p) => p.setMap(null));
    };
  }, [map, corridors, visible, highlightedCorridorId]);

  return null;
}

interface CameraControllerProps {
  selectedPlace: MapPlaceDetails | null;
  computedRoute: ComputedLiveRoute | null;
  navActive: boolean;
  navProgress: number;
  fitSignal: number;
  centerRequest: { lat: number; lng: number; zoom: number; seq: number } | null;
  onBoundsChanged: (centerKey: string) => void;
}

function CameraController({
  selectedPlace,
  computedRoute,
  navActive,
  navProgress,
  fitSignal,
  centerRequest,
  onBoundsChanged,
}: CameraControllerProps) {
  const map = useMap();
  const lastPlaceIdRef = useRef<string | null>(null);
  const lastNavPanRef = useRef<number>(0);

  // Track map center gently for autocomplete locationBias
  useEffect(() => {
    if (!map) return;
    const listener = map.addListener('idle', () => {
      const c = map.getCenter();
      if (c) {
        onBoundsChanged(`${c.lat().toFixed(2)},${c.lng().toFixed(2)}`);
      }
    });
    return () => listener.remove();
  }, [map, onBoundsChanged]);

  // Fly to newly selected place
  useEffect(() => {
    if (!map || !selectedPlace || navActive) return;
    if (lastPlaceIdRef.current === selectedPlace.id) return;
    lastPlaceIdRef.current = selectedPlace.id;
    map.panTo({ lat: selectedPlace.lat, lng: selectedPlace.lng });
    const currentZoom = map.getZoom() ?? 12;
    if (currentZoom < 14) {
      map.setZoom(15);
    }
  }, [map, selectedPlace, navActive]);

  // Explicit recenter / geolocation requests
  useEffect(() => {
    if (!map || !centerRequest) return;
    map.panTo({ lat: centerRequest.lat, lng: centerRequest.lng });
    map.setZoom(centerRequest.zoom);
  }, [map, centerRequest]);

  // Explicit "Fit Route" button signal
  useEffect(() => {
    if (!map || fitSignal === 0) return;
    if (computedRoute && computedRoute.path.length >= 2) {
      const bounds = new google.maps.LatLngBounds();
      computedRoute.path.forEach((p) => bounds.extend(p));
      map.fitBounds(bounds, 72);
    } else if (selectedPlace) {
      map.panTo({ lat: selectedPlace.lat, lng: selectedPlace.lng });
      map.setZoom(15);
    } else {
      map.panTo(KARACHI_CENTER);
      map.setZoom(12);
    }
  }, [map, fitSignal, computedRoute, selectedPlace]);

  // Keep camera loosely following live navigation marker
  useEffect(() => {
    if (!map || !navActive || !computedRoute || computedRoute.path.length < 2) return;
    const now = Date.now();
    if (now - lastNavPanRef.current < 1200) return;
    lastNavPanRef.current = now;
    const pos = getVehiclePosition(computedRoute.path, navProgress);
    if (pos) {
      map.panTo(pos);
    }
  }, [map, navActive, computedRoute, navProgress]);

  return null;
}

interface PlacesLookupBridgeProps {
  selectedPlace: MapPlaceDetails | null;
  onNearbyStationsChange: (stations: NearbyStationItem[], loading: boolean) => void;
  clickLookupTrigger: { lat: number; lng: number; seq: number } | null;
  onResolvedClickPlace: (place: MapPlaceDetails) => void;
}

function PlacesLookupBridge({
  selectedPlace,
  onNearbyStationsChange,
  clickLookupTrigger,
  onResolvedClickPlace,
}: PlacesLookupBridgeProps) {
  const placesLib = useMapsLibrary('places');
  const lastStationsKeyRef = useRef<string | null>(null);
  const lastClickSeqRef = useRef<number>(0);

  // Recommend nearby transit stations whenever a place is inspected
  const placeKey = selectedPlace
    ? `${selectedPlace.id}:${selectedPlace.lat.toFixed(4)},${selectedPlace.lng.toFixed(4)}`
    : '';

  useEffect(() => {
    if (!selectedPlace || !placeKey) return;
    if (lastStationsKeyRef.current === placeKey) return;
    lastStationsKeyRef.current = placeKey;

    let cancelled = false;
    const karachiNearby = isNearKarachi(selectedPlace.lat, selectedPlace.lng)
      ? recommendNearbyKarachiStations(selectedPlace.lat, selectedPlace.lng, 4)
      : [];

    if (!placesLib) {
      onNearbyStationsChange(karachiNearby, false);
      return;
    }

    onNearbyStationsChange(karachiNearby, true);
    fetchNearbyTransitStations(placesLib, selectedPlace.lat, selectedPlace.lng).then(
      (googleStations) => {
        if (cancelled) return;
        const merged = [...karachiNearby];
        for (const gs of googleStations) {
          const dup = merged.some(
            (m) => m.name.toLowerCase() === gs.name.toLowerCase()
          );
          if (!dup) merged.push(gs);
        }
        merged.sort((a, b) => a.distanceKm - b.distanceKm);
        onNearbyStationsChange(merged.slice(0, 5), false);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [placesLib, selectedPlace, placeKey, onNearbyStationsChange]);

  // Reverse-lookup clicked map coordinates to show real Google Places photos & reviews
  useEffect(() => {
    if (!clickLookupTrigger || clickLookupTrigger.seq === lastClickSeqRef.current) return;
    lastClickSeqRef.current = clickLookupTrigger.seq;
    const { lat, lng } = clickLookupTrigger;

    const fallbackPlace: MapPlaceDetails = {
      id: `pin-${lat.toFixed(5)}-${lng.toFixed(5)}`,
      name: `Pinned Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      address: `${lat.toFixed(5)}° N, ${lng.toFixed(5)}° E`,
      lat,
      lng,
      photos: [],
      reviews: [],
      source: 'dropped_pin',
    };

    if (!placesLib) {
      onResolvedClickPlace(fallbackPlace);
      return;
    }

    let cancelled = false;
    lookupPlaceAtCoordinates(placesLib, lat, lng).then((found) => {
      if (cancelled) return;
      onResolvedClickPlace(found ?? fallbackPlace);
    });

    return () => {
      cancelled = true;
    };
  }, [placesLib, clickLookupTrigger, onResolvedClickPlace]);

  return null;
}

export interface GoogleTransitMapProps {
  stops: TransitStop[];
  corridors: TransitCorridor[];
  hazards: HazardReport[];
  condition: ConditionMode;
  origin: RouteWaypoint | null;
  destination: RouteWaypoint | null;
  waypoints: RouteWaypoint[];
  selectedPlace: MapPlaceDetails | null;
  computedRoute: ComputedLiveRoute | null;
  travelMode: TravelModeOption;
  pickTarget: 'origin' | 'stop' | 'destination' | null;
  pickPinMode: boolean;
  highlightedCorridorId: string | null;
  navActive: boolean;
  navProgress: number;
  onMapPickHazard: (lat: number, lng: number) => void;
  onMapPickWaypoint: (lat: number, lng: number, target: 'origin' | 'stop' | 'destination') => void;
  onSelectPlace: (place: MapPlaceDetails) => void;
  onSelectKarachiStop: (stop: TransitStop) => void;
  onNearbyStationsChange: (stations: NearbyStationItem[], loading: boolean) => void;
  onRouteComputed: (route: ComputedLiveRoute | null) => void;
  onRouteLoading: (loading: boolean) => void;
  onRouteError: (error: string | null) => void;
  onBiasCenterChange: (centerKey: string) => void;
}

export function GoogleTransitMap({
  stops,
  corridors,
  hazards,
  condition,
  origin,
  destination,
  waypoints,
  selectedPlace,
  computedRoute,
  travelMode,
  pickTarget,
  pickPinMode,
  highlightedCorridorId,
  navActive,
  navProgress,
  onMapPickHazard,
  onMapPickWaypoint,
  onSelectPlace,
  onSelectKarachiStop,
  onNearbyStationsChange,
  onRouteComputed,
  onRouteLoading,
  onRouteError,
  onBiasCenterChange,
}: GoogleTransitMapProps) {
  const [mapType, setMapType] = useState<'roadmap' | 'satellite'>('roadmap');
  const [showCorridors, setShowCorridors] = useState(true);
  const [showHubs, setShowHubs] = useState(true);
  const [showHazards, setShowHazards] = useState(true);
  const [fitSignal, setFitSignal] = useState(0);
  const [centerRequest, setCenterRequest] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    seq: number;
  } | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);
  const [clickLookupTrigger, setClickLookupTrigger] = useState<{
    lat: number;
    lng: number;
    seq: number;
  } | null>(null);
  const clickSeqRef = useRef(0);

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      const latLng = ev.detail.latLng;
      if (!latLng) return;
      const lat = Number(latLng.lat.toFixed(5));
      const lng = Number(latLng.lng.toFixed(5));

      if (pickPinMode) {
        onMapPickHazard(lat, lng);
        return;
      }
      if (pickTarget) {
        onMapPickWaypoint(lat, lng, pickTarget);
        return;
      }

      clickSeqRef.current += 1;
      setClickLookupTrigger({ lat, lng, seq: clickSeqRef.current });
    },
    [pickPinMode, pickTarget, onMapPickHazard, onMapPickWaypoint]
  );

  const handleLocateMe = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoNotice('Geolocation unavailable in this browser.');
      setTimeout(() => setGeoNotice(null), 3000);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setCenterRequest({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          zoom: 15,
          seq: Date.now(),
        });
      },
      () => {
        setLocating(false);
        setGeoNotice('Location permission denied — centered on Karachi.');
        setCenterRequest({ ...KARACHI_CENTER, zoom: 12, seq: Date.now() });
        setTimeout(() => setGeoNotice(null), 3200);
      },
      { timeout: 6000 }
    );
  }, []);

  const vehiclePos = useMemo(() => {
    if (!navActive || !computedRoute || computedRoute.path.length < 2) return null;
    return getVehiclePosition(computedRoute.path, navProgress);
  }, [navActive, computedRoute, navProgress]);

  const colorScheme =
    condition === 'day' ? ColorScheme.LIGHT : ColorScheme.DARK;

  const isPicking = Boolean(pickPinMode || pickTarget);

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-canvas ${
        isPicking ? 'cursor-crosshair' : ''
      }`}
    >
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={KARACHI_CENTER}
        defaultZoom={12}
        gestureHandling="greedy"
        disableDefaultUI
        colorScheme={colorScheme}
        mapTypeId={mapType}
        onClick={handleMapClick}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        className="h-full w-full"
      >
        <RouteLayer
          origin={origin}
          destination={destination}
          waypoints={waypoints}
          travelMode={travelMode}
          onRouteComputed={onRouteComputed}
          onRouteLoading={onRouteLoading}
          onRouteError={onRouteError}
        />

        <CorridorLayer
          corridors={corridors}
          visible={showCorridors}
          highlightedCorridorId={highlightedCorridorId}
        />

        <CameraController
          selectedPlace={selectedPlace}
          computedRoute={computedRoute}
          navActive={navActive}
          navProgress={navProgress}
          fitSignal={fitSignal}
          centerRequest={centerRequest}
          onBoundsChanged={onBiasCenterChange}
        />

        <PlacesLookupBridge
          selectedPlace={selectedPlace}
          onNearbyStationsChange={onNearbyStationsChange}
          clickLookupTrigger={clickLookupTrigger}
          onResolvedClickPlace={onSelectPlace}
        />

        {/* Verified Karachi Transit Stops */}
        {showHubs &&
          stops.map((s) => (
            <AdvancedMarker
              key={s.id}
              position={{ lat: s.lat, lng: s.lng }}
              title={`${s.name} — ${s.area}`}
              onClick={() => onSelectKarachiStop(s)}
            >
              <div
                className={`flex items-center justify-center rounded-full border-2 shadow-md transition-transform hover:scale-125 ${
                  s.isVenue
                    ? 'h-4.5 w-4.5 border-warn bg-canvas ring-2 ring-warn/40'
                    : s.isHub
                      ? 'h-3.5 w-3.5 border-accent bg-panel'
                      : 'h-2.5 w-2.5 border-ok bg-panel'
                }`}
              />
            </AdvancedMarker>
          ))}

        {/* Hazard Report Pins */}
        {showHazards &&
          hazards.map((h) => {
            const color =
              h.severity === 'High'
                ? '#ef4444'
                : h.severity === 'Medium'
                  ? '#f59e0b'
                  : '#06b6d4';
            return (
              <AdvancedMarker
                key={h.id}
                position={{ lat: h.lat, lng: h.lng }}
                title={`${h.category} (${h.severity}) — ${h.locationLabel || 'Karachi'}`}
                zIndex={15}
              >
                <div className="relative flex items-center justify-center">
                  {h.severity === 'High' && (
                    <span
                      className="safar-hazard-ring absolute h-7 w-7 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                  )}
                  <span
                    className="relative flex h-5 w-5 items-center justify-center rounded-full border-2 border-canvas text-[10px] font-bold text-canvas shadow-lg"
                    style={{ backgroundColor: color }}
                  >
                    !
                  </span>
                </div>
              </AdvancedMarker>
            );
          })}

        {/* Selected / Searched Place Pin */}
        {selectedPlace && (
          <AdvancedMarker
            position={{ lat: selectedPlace.lat, lng: selectedPlace.lng }}
            title={selectedPlace.name}
            zIndex={28}
          >
            <div className="relative flex items-center justify-center">
              <span className="safar-radar-ring absolute h-8 w-8 rounded-full border border-accent" />
              <Pin
                background="#06b6d4"
                borderColor="#0b1120"
                glyphColor="#0b1120"
                scale={1.15}
              />
            </div>
          </AdvancedMarker>
        )}

        {/* Waypoint Markers: Origin (A), Intermediate Stops (1,2..), Destination (B) */}
        {origin && (
          <AdvancedMarker
            position={{ lat: origin.lat, lng: origin.lng }}
            title={`Start: ${origin.name}`}
            zIndex={35}
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-canvas bg-accent text-xs font-bold text-canvas shadow-lg">
              A
            </div>
          </AdvancedMarker>
        )}

        {waypoints.map((wp, idx) => (
          <AdvancedMarker
            key={wp.id}
            position={{ lat: wp.lat, lng: wp.lng }}
            title={`Stop ${idx + 1}: ${wp.name}`}
            zIndex={34}
          >
            <div className="flex h-6.5 w-6.5 items-center justify-center rounded-full border-2 border-canvas bg-warn text-[11px] font-bold text-canvas shadow-lg">
              {idx + 1}
            </div>
          </AdvancedMarker>
        ))}

        {destination && (
          <AdvancedMarker
            position={{ lat: destination.lat, lng: destination.lng }}
            title={`Destination: ${destination.name}`}
            zIndex={35}
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-canvas bg-ok text-xs font-bold text-canvas shadow-lg">
              B
            </div>
          </AdvancedMarker>
        )}

        {/* Live Navigation Vehicle Marker */}
        {vehiclePos && (
          <AdvancedMarker
            position={vehiclePos}
            title="Live navigation position"
            zIndex={40}
          >
            <div className="safar-live-vehicle flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-accent text-canvas shadow-[0_0_20px_rgba(6,182,212,0.85)]">
              <Navigation className="h-4 w-4" fill="currentColor" />
            </div>
          </AdvancedMarker>
        )}
      </GoogleMap>

      {/* Atmospheric weather overlay (Rain streaks / Rush tint / Day glow) */}
      <WeatherOverlay condition={condition} />

      {/* Active Click-Pick Prompt Banner */}
      {isPicking && (
        <div className="pointer-events-none absolute top-16 left-1/2 z-[540] -translate-x-1/2 rounded-full border border-accent bg-panel/95 px-4 py-1.5 text-xs font-semibold text-accent-text shadow-xl backdrop-blur-md">
          <span className="flex items-center gap-1.5">
            <Crosshair className="h-3.5 w-3.5" />
            {pickPinMode
              ? 'Click anywhere on the map to drop hazard pin'
              : pickTarget === 'origin'
                ? 'Click map to set Start (A)'
                : pickTarget === 'destination'
                  ? 'Click map to set Destination (B)'
                  : 'Click map to add intermediate stop'}
          </span>
        </div>
      )}

      {/* Geolocation Toast */}
      {geoNotice && (
        <div className="pointer-events-none absolute bottom-16 left-1/2 z-[540] -translate-x-1/2 rounded-full border border-border-strong bg-panel/95 px-3.5 py-1.5 text-[11px] font-medium text-ink shadow-xl backdrop-blur-md">
          {geoNotice}
        </div>
      )}

      {/* Floating Map Controls (Bottom-Right, clear of Ask AI pill & Google attribution) */}
      <div className="absolute right-3 bottom-9 z-[520] flex flex-col gap-1.5 lg:bottom-20">
        <button
          type="button"
          onClick={() => setMapType((m) => (m === 'roadmap' ? 'satellite' : 'roadmap'))}
          title={mapType === 'roadmap' ? 'Switch to Satellite view' : 'Switch to Map view'}
          aria-label="Toggle satellite view"
          className={`flex h-9 w-9 items-center justify-center rounded-xl border shadow-lg backdrop-blur-md transition-colors ${
            mapType === 'satellite'
              ? 'border-accent bg-accent text-accent-ink'
              : 'border-border-main bg-panel/92 text-ink hover:border-accent hover:text-accent-text'
          }`}
        >
          <Satellite className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setShowCorridors((v) => !v)}
          title="Toggle Karachi transit corridors"
          aria-label="Toggle transit corridors"
          className={`flex h-9 w-9 items-center justify-center rounded-xl border shadow-lg backdrop-blur-md transition-colors ${
            showCorridors
              ? 'border-ok bg-ok-tint text-ok-text'
              : 'border-border-main bg-panel/92 text-ink-muted hover:text-ink'
          }`}
        >
          <Layers className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setShowHubs((v) => !v)}
          title="Toggle verified Karachi stations"
          aria-label="Toggle Karachi stations"
          className={`flex h-9 w-9 items-center justify-center rounded-xl border shadow-lg backdrop-blur-md transition-colors ${
            showHubs
              ? 'border-accent bg-accent-tint text-accent-text'
              : 'border-border-main bg-panel/92 text-ink-muted hover:text-ink'
          }`}
        >
          <TrainFront className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setShowHazards((v) => !v)}
          title="Toggle hazard pins"
          aria-label="Toggle hazard pins"
          className={`flex h-9 w-9 items-center justify-center rounded-xl border shadow-lg backdrop-blur-md transition-colors ${
            showHazards
              ? 'border-warn bg-warn-tint text-warn-text'
              : 'border-border-main bg-panel/92 text-ink-muted hover:text-ink'
          }`}
        >
          <AlertTriangle className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setFitSignal((s) => s + 1)}
          title="Fit route or recenter"
          aria-label="Fit route"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-main bg-panel/92 text-ink shadow-lg backdrop-blur-md transition-colors hover:border-accent hover:text-accent-text"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleLocateMe}
          disabled={locating}
          title="Center on my location"
          aria-label="Center on my location"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-main bg-panel/92 text-ink shadow-lg backdrop-blur-md transition-colors hover:border-accent hover:text-accent-text disabled:opacity-50"
        >
          <LocateFixed className={`h-4 w-4 ${locating ? 'animate-pulse text-accent' : ''}`} />
        </button>
      </div>

      {/* Compact Legend Pill (Bottom-Left above Google watermark) */}
      <div className="pointer-events-none absolute bottom-9 left-3 z-[510] hidden items-center gap-3 rounded-full border border-border-main/90 bg-panel/90 px-3 py-1.5 text-[11px] text-ink-muted shadow-lg backdrop-blur-md lg:flex">
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-accent" /> Start / BRT
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-warn" /> Stop
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-ok" /> End / Bus
        </span>
        <span className="flex items-center gap-1">
          <MapPin className="h-3 w-3 text-accent" /> Click any place
        </span>
      </div>
    </div>
  );
}
