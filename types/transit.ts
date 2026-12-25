export type TransitMode = 'BRT' | 'PeoplesBus' | 'LocalBus' | 'Rickshaw' | 'RideHail';
export type FilterMode = 'All' | Exclude<TransitMode, 'LocalBus'>;
export type DelayStatus = 'On Time' | 'Moderate Delay' | 'Delayed';
export type HazardCategory = 'Traffic' | 'Crowd' | 'Waterlogging' | 'Roadblock';
export type HazardSeverity = 'Low' | 'Medium' | 'High';
export type AiSource = 'gemini_live' | 'cached_preview';
export type ConditionMode = 'night' | 'day' | 'rain' | 'rush';

export interface TransitStop {
  id: string;
  name: string;
  urduName: string;
  area: string;
  lat: number;
  lng: number;
  modes: TransitMode[];
  isHub?: boolean;
  isVenue?: boolean;
}

export interface TransitCorridor {
  id: string;
  name: string;
  shortCode: string;
  mode: TransitMode;
  color: string;
  stopIds: string[];
  polyline: [number, number][];
  baseHeadwayMins: number;
  corridorNote?: string;
}

export interface RouteOption {
  id: string;
  mode: TransitMode;
  name: string;
  estimatedMinutes: number;
  farePkrRange: [number, number];
  transfers: number;
  delayStatus: DelayStatus;
  coordinates: [number, number][];
  subtitle: string;
  badge?: 'Best Value' | 'Fastest' | '0 Transfers' | 'Pink Bus Option';
  corridorIds: string[];
  stopIds: string[];
  stopNames: string[];
  frequencyLabel?: string;
  distanceKm: number;
  fareNote?: string;
  surgeLabel?: string;
  reliabilityScore?: number;
  rideHailDetail?: {
    bikeFarePkr: number;
    carFarePkr: number;
    bikeMins: number;
    carMins: number;
  };
}

export interface RouteComparisonResult {
  origin: TransitStop;
  destination: TransitStop;
  distanceKm: number;
  co2SavedKg: number;
  carBaselineFarePkr: number;
  options: RouteOption[];
  activeHazardCount: number;
  nearHazards: HazardReport[];
  condition: ConditionMode;
  conditionNotice?: string;
  surgeMultiplier: number;
}

export interface HazardReport {
  id: string;
  category: HazardCategory;
  severity: HazardSeverity;
  note: string;
  lat: number;
  lng: number;
  timestamp: string;
  aiSummary?: string;
  locationLabel?: string;
  photoThumbDataUrl?: string;
  aiSource?: AiSource;
  isSeeded?: boolean;
  confirmations?: number;
}

export interface FavoriteRoute {
  id: string;
  originId: string;
  destinationId: string;
  routeId: string;
  label: string;
  savedAt: string;
}

export interface TripHistoryEntry {
  id: string;
  originName: string;
  destinationName: string;
  routeName: string;
  mode: TransitMode;
  durationMins: number;
  farePkr: number;
  savedPkr: number;
  co2SavedKg: number;
  distanceKm: number;
  condition: ConditionMode;
  completedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isRtl?: boolean;
  language?: 'en' | 'roman_ur' | 'ur';
  recommendedRouteId?: string | null;
  recommendedMode?: TransitMode | null;
  originStopId?: string | null;
  destinationStopId?: string | null;
  fareSummary?: string;
  etaSummary?: string;
  source?: AiSource;
  timestamp: string;
}

export interface ChatRouteRequest {
  action: 'chat_route';
  message: string;
  currentOriginId?: string;
  currentDestinationId?: string;
  activeHazards?: Array<{
    category: HazardCategory;
    severity: HazardSeverity;
    locationLabel?: string;
  }>;
}

export interface ChatRouteResponse {
  reply: string;
  language: 'en' | 'roman_ur' | 'ur';
  originStopId: string | null;
  destinationStopId: string | null;
  recommendedRouteId: string | null;
  recommendedMode: TransitMode | null;
  source: AiSource;
  model: string;
}

export interface AnalyzePhotoRequest {
  action: 'analyze_photo';
  imageBase64?: string;
  mimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
  note?: string;
  locationLabel?: string;
}

export interface AnalyzePhotoResponse {
  category: HazardCategory;
  severity: HazardSeverity;
  aiSummary: string;
  confidence: 'High' | 'Medium' | 'Low';
  source: AiSource;
  model: string;
}

export type TravelModeOption = 'DRIVING' | 'WALKING' | 'BICYCLING' | 'TRANSIT';

export interface PlaceReviewItem {
  authorName: string;
  authorPhotoUrl?: string;
  rating: number;
  relativeTime?: string;
  text: string;
}

export interface PlacePhotoItem {
  url: string;
  attributions?: string[];
}

export interface MapPlaceDetails {
  id: string;
  name: string;
  address?: string;
  editorialSummary?: string;
  lat: number;
  lng: number;
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  primaryTypeLabel?: string;
  isOpen?: boolean | null;
  weekdayDescriptions?: string[];
  websiteUri?: string;
  nationalPhoneNumber?: string;
  googleMapsUri?: string;
  photos: PlacePhotoItem[];
  reviews: PlaceReviewItem[];
  source: 'google_places' | 'karachi_stop' | 'dropped_pin';
}

export interface RouteWaypoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  address?: string;
  placeId?: string;
  stopId?: string;
}

export interface LiveRouteStep {
  instruction: string;
  distanceMeters: number;
  durationMillis: number;
  maneuver?: string;
}

export interface ComputedLiveRoute {
  distanceMeters: number;
  durationMillis: number;
  travelMode: TravelModeOption;
  path: Array<{ lat: number; lng: number }>;
  steps: LiveRouteStep[];
  legCount: number;
}

export interface NearbyStationItem {
  id: string;
  name: string;
  area?: string;
  lat: number;
  lng: number;
  distanceKm: number;
  walkMins: number;
  driveMins: number;
  source: 'karachi_network' | 'google_places';
  rating?: number;
  modes?: TransitMode[];
  stopId?: string;
}

export interface SavedPlaceItem {
  id: string;
  name: string;
  address?: string;
  lat: number;
  lng: number;
  rating?: number;
  photoUrl?: string;
  savedAt: string;
}

