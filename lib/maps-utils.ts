import { KARACHI_STOPS, haversineKm } from '@/data/karachi-routes';
import type { NearbyStationItem } from '@/types/transit';

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 m';
  if (meters < 1000) return `${Math.round(meters)} m`;
  const km = meters / 1000;
  return km >= 100 ? `${Math.round(km)} km` : `${km.toFixed(1)} km`;
}

export function formatDuration(millis: number): string {
  if (!Number.isFinite(millis) || millis <= 0) return '1 min';
  const totalMins = Math.max(1, Math.round(millis / 60000));
  if (totalMins < 60) return `${totalMins} min`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
}

export function isNearKarachi(lat: number, lng: number): boolean {
  return lat >= 24.65 && lat <= 25.35 && lng >= 66.65 && lng <= 67.55;
}

export function recommendNearbyKarachiStations(
  lat: number,
  lng: number,
  limit = 4
): NearbyStationItem[] {
  return KARACHI_STOPS.map((stop) => {
    const roadKm = haversineKm([lat, lng], [stop.lat, stop.lng]) * 1.25;
    return {
      id: `kstop-${stop.id}`,
      name: stop.name,
      area: stop.area,
      lat: stop.lat,
      lng: stop.lng,
      distanceKm: roadKm,
      walkMins: Math.max(1, Math.round((roadKm / 4.8) * 60)),
      driveMins: Math.max(1, Math.round((roadKm / 24) * 60)),
      source: 'karachi_network' as const,
      modes: stop.modes,
      stopId: stop.id,
    };
  })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

export function isMapsQuotaError(err: unknown): boolean {
  if (!err) return false;
  const text = String(err);
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('OverQuotaMapError') ||
    text.includes('QuotaExceededError') ||
    text.includes('429')
  );
}

export function triggerMapsQuotaBanner(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

export function humanizePlaceType(primaryType?: string | null): string | undefined {
  if (!primaryType) return undefined;
  return primaryType
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
