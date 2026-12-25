import { haversineKm } from '@/data/karachi-routes';
import {
  humanizePlaceType,
  isMapsQuotaError,
  triggerMapsQuotaBanner,
} from '@/lib/maps-utils';
import type { MapPlaceDetails, NearbyStationItem } from '@/types/transit';

export const PLACE_DETAIL_FIELDS: string[] = [
  'id',
  'displayName',
  'editorialSummary',
  'formattedAddress',
  'location',
  'rating',
  'userRatingCount',
  'priceLevel',
  'primaryType',
  'regularOpeningHours',
  'photos',
  'reviews',
  'websiteURI',
  'nationalPhoneNumber',
  'googleMapsURI',
];

function formatPriceLevel(level?: google.maps.places.PriceLevel | string | null): string | undefined {
  if (!level) return undefined;
  switch (String(level)) {
    case 'FREE':
      return 'Free';
    case 'INEXPENSIVE':
      return '$';
    case 'MODERATE':
      return '$$';
    case 'EXPENSIVE':
      return '$$$';
    case 'VERY_EXPENSIVE':
      return '$$$$';
    default:
      return undefined;
  }
}

export function mapGooglePlaceToDetails(place: google.maps.places.Place): MapPlaceDetails | null {
  const loc = place.location;
  if (!loc) return null;

  const lat = typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
  const lng = typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const photos = (place.photos ?? [])
    .slice(0, 6)
    .map((photo) => {
      try {
        const url = photo.getURI({ maxWidth: 720, maxHeight: 480 });
        const attributions = (photo.authorAttributions ?? [])
          .map((a) => a.displayName)
          .filter((n): n is string => Boolean(n));
        return { url, attributions };
      } catch {
        return null;
      }
    })
    .filter((p): p is { url: string; attributions: string[] } => Boolean(p?.url));

  const reviews = (place.reviews ?? [])
    .slice(0, 5)
    .map((rev) => ({
      authorName: rev.authorAttribution?.displayName || 'Google Reviewer',
      authorPhotoUrl: rev.authorAttribution?.photoURI || undefined,
      rating: typeof rev.rating === 'number' ? rev.rating : 0,
      relativeTime: rev.relativePublishTimeDescription || undefined,
      text: rev.text || '',
    }))
    .filter((r) => Boolean(r.text || r.rating > 0));

  let isOpen: boolean | null = null;
  try {
    const maybeOpen = place.regularOpeningHours as
      | { isOpen?: (() => boolean) | boolean; weekdayDescriptions?: string[] }
      | undefined;
    if (maybeOpen && typeof maybeOpen.isOpen === 'function') {
      isOpen = maybeOpen.isOpen();
    } else if (typeof maybeOpen?.isOpen === 'boolean') {
      isOpen = maybeOpen.isOpen;
    }
  } catch {
    isOpen = null;
  }

  return {
    id: place.id || `place-${lat.toFixed(5)}-${lng.toFixed(5)}`,
    name: place.displayName || 'Selected Location',
    editorialSummary:
      typeof place.editorialSummary === 'string' && place.editorialSummary.trim()
        ? place.editorialSummary.trim()
        : undefined,
    address: place.formattedAddress || undefined,
    lat,
    lng,
    rating: typeof place.rating === 'number' ? place.rating : undefined,
    userRatingCount:
      typeof place.userRatingCount === 'number' ? place.userRatingCount : undefined,
    priceLevel: formatPriceLevel(place.priceLevel),
    primaryTypeLabel: humanizePlaceType(place.primaryType),
    isOpen,
    weekdayDescriptions: place.regularOpeningHours?.weekdayDescriptions ?? undefined,
    websiteUri: place.websiteURI || undefined,
    nationalPhoneNumber: place.nationalPhoneNumber || undefined,
    googleMapsUri: place.googleMapsURI || undefined,
    photos,
    reviews,
    source: 'google_places',
  };
}

export async function fetchNearbyTransitStations(
  placesLib: google.maps.PlacesLibrary,
  lat: number,
  lng: number
): Promise<NearbyStationItem[]> {
  try {
    const { places } = await placesLib.Place.searchNearby({
      fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating'],
      locationRestriction: {
        center: { lat, lng },
        radius: 3500,
      },
      includedTypes: ['transit_station', 'bus_station', 'subway_station', 'train_station'],
      maxResultCount: 4,
      rankPreference: placesLib.SearchNearbyRankPreference.DISTANCE,
    });

    if (!places || places.length === 0) return [];

    const results: NearbyStationItem[] = [];
    for (const p of places) {
      if (!p.location) continue;
      const pLat = typeof p.location.lat === 'function' ? p.location.lat() : Number(p.location.lat);
      const pLng = typeof p.location.lng === 'function' ? p.location.lng() : Number(p.location.lng);
      const distKm = Math.max(0.05, haversineKm([lat, lng], [pLat, pLng]) * 1.2);
      results.push({
        id: p.id || `station-${pLat.toFixed(4)}-${pLng.toFixed(4)}`,
        name: p.displayName || 'Transit Station',
        area: p.formattedAddress || undefined,
        lat: pLat,
        lng: pLng,
        distanceKm: distKm,
        walkMins: Math.max(1, Math.round((distKm / 4.8) * 60)),
        driveMins: Math.max(1, Math.round((distKm / 26) * 60)),
        source: 'google_places',
        rating: typeof p.rating === 'number' ? p.rating : undefined,
      });
    }
    return results;
  } catch (err) {
    if (isMapsQuotaError(err)) {
      triggerMapsQuotaBanner();
    }
    return [];
  }
}

export async function lookupPlaceAtCoordinates(
  placesLib: google.maps.PlacesLibrary,
  lat: number,
  lng: number
): Promise<MapPlaceDetails | null> {
  try {
    const { places } = await placesLib.Place.searchNearby({
      fields: PLACE_DETAIL_FIELDS,
      locationRestriction: {
        center: { lat, lng },
        radius: 110,
      },
      maxResultCount: 1,
      rankPreference: placesLib.SearchNearbyRankPreference.DISTANCE,
    });
    if (places && places.length > 0) {
      return mapGooglePlaceToDetails(places[0]);
    }
    return null;
  } catch (err) {
    if (isMapsQuotaError(err)) {
      triggerMapsQuotaBanner();
    }
    return null;
  }
}
