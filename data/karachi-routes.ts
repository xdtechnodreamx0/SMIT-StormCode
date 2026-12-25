import type {
  ConditionMode,
  DelayStatus,
  HazardReport,
  RouteComparisonResult,
  RouteOption,
  TransitCorridor,
  TransitStop,
} from '@/types/transit';

export const KARACHI_STOPS: TransitStop[] = [
  {
    id: 'abdullah-chowk',
    name: 'Abdullah Chowk (Surjani)',
    urduName: 'عبداللہ چوک',
    area: 'Green Line BRT North Term.',
    lat: 25.02374,
    lng: 67.06365,
    modes: ['BRT', 'LocalBus', 'Rickshaw', 'RideHail'],
    isHub: true,
  },
  {
    id: 'power-house',
    name: 'Power House Chowrangi',
    urduName: 'پاور ہاؤس چورنگی',
    area: 'Green Line / R2–R4',
    lat: 24.98401,
    lng: 67.06607,
    modes: ['BRT', 'PeoplesBus', 'Rickshaw', 'RideHail'],
    isHub: true,
  },
  {
    id: 'naya-nazimabad',
    name: 'Naya Nazimabad IT Park',
    urduName: 'نیا ناظم آباد',
    area: 'Hackathon Venue (Feeder)',
    lat: 24.9753,
    lng: 67.0258,
    modes: ['BRT', 'PeoplesBus', 'Rickshaw', 'RideHail'],
    isVenue: true,
  },
  {
    id: 'nagan-chowrangi',
    name: 'Nagan Chowrangi',
    urduName: 'ناگن چورنگی',
    area: 'Green Line / R2–R4',
    lat: 24.96647,
    lng: 67.06705,
    modes: ['BRT', 'PeoplesBus', 'Rickshaw', 'RideHail'],
    isHub: true,
  },
  {
    id: 'board-office',
    name: 'Board Office (Orange Xfer)',
    urduName: 'بورڈ آفس',
    area: 'Green ↔ Orange BRT · R3',
    lat: 24.92675,
    lng: 67.03327,
    modes: ['BRT', 'PeoplesBus', 'Rickshaw', 'RideHail'],
    isHub: true,
  },
  {
    id: 'nazimabad-1',
    name: 'Nazimabad No. 1 BRT',
    urduName: 'ناظم آباد نمبر 1',
    area: 'Green Line BRT',
    lat: 24.89976,
    lng: 67.03044,
    modes: ['BRT', 'LocalBus', 'Rickshaw', 'RideHail'],
    isHub: true,
  },
  {
    id: 'lasbela-chowk',
    name: 'Lasbela Chowk',
    urduName: 'لسبیلہ چوک',
    area: 'Green Line BRT',
    lat: 24.88579,
    lng: 67.0345,
    modes: ['BRT', 'LocalBus', 'Rickshaw', 'RideHail'],
  },
  {
    id: 'numaish',
    name: 'Numaish Chowrangi',
    urduName: 'نمائش چورنگی',
    area: 'Green Line South Term. / R4 / R10',
    lat: 24.87306,
    lng: 67.03643,
    modes: ['BRT', 'PeoplesBus', 'Rickshaw', 'RideHail'],
    isHub: true,
  },
  {
    id: 'saddar',
    name: 'Saddar / Empress Market',
    urduName: 'صدر ایمپریس مارکیٹ',
    area: 'Central Hub · Feeder / R12',
    lat: 24.8621,
    lng: 67.02949,
    modes: ['PeoplesBus', 'LocalBus', 'Rickshaw', 'RideHail'],
    isHub: true,
  },
  {
    id: 'tower',
    name: 'Merewether Tower',
    urduName: 'ٹاور',
    area: 'R4 / R8 / R9 / R13 Term.',
    lat: 24.849,
    lng: 66.99744,
    modes: ['PeoplesBus', 'LocalBus', 'Rickshaw', 'RideHail'],
    isHub: true,
  },
  {
    id: 'gulshan-chowrangi',
    name: 'Gulshan Chowrangi',
    urduName: 'گلشن چورنگی',
    area: 'Peoples Bus R2',
    lat: 24.92439,
    lng: 67.09156,
    modes: ['PeoplesBus', 'LocalBus', 'Rickshaw', 'RideHail'],
    isHub: true,
  },
  {
    id: 'gulshan-nipa',
    name: 'NIPA Chowrangi',
    urduName: 'نیپا چورنگی',
    area: 'Peoples Bus R2 (University Rd)',
    lat: 24.91757,
    lng: 67.09701,
    modes: ['PeoplesBus', 'LocalBus', 'Rickshaw', 'RideHail'],
    isHub: true,
  },
  {
    id: 'civic-centre',
    name: 'Civic Centre / Hasan Sq',
    urduName: 'سوک سینٹر',
    area: 'Peoples Bus R3',
    lat: 24.89956,
    lng: 67.07304,
    modes: ['PeoplesBus', 'LocalBus', 'Rickshaw', 'RideHail'],
    isHub: true,
  },
  {
    id: 'karsaz',
    name: 'Karsaz (Shahrah-e-Faisal)',
    urduName: 'کارساز',
    area: 'R1 / R3 / R9 Corridor',
    lat: 24.89033,
    lng: 67.09908,
    modes: ['PeoplesBus', 'LocalBus', 'Rickshaw', 'RideHail'],
  },
  {
    id: 'drigh-road',
    name: 'Drigh Road Station',
    urduName: 'ڈرگ روڈ اسٹیشن',
    area: 'R1 / R2 / R9 Junction',
    lat: 24.88632,
    lng: 67.12619,
    modes: ['PeoplesBus', 'LocalBus', 'Rickshaw', 'RideHail'],
    isHub: true,
  },
  {
    id: 'nursery',
    name: 'Nursery (Shahrah-e-Faisal)',
    urduName: 'نرسری',
    area: 'R1 / R3 / R9',
    lat: 24.85989,
    lng: 67.0586,
    modes: ['PeoplesBus', 'LocalBus', 'Rickshaw', 'RideHail'],
  },
  {
    id: 'ftc',
    name: 'FTC Flyover',
    urduName: 'ایف ٹی سی',
    area: 'R1 / R3 / R9 Junction',
    lat: 24.85845,
    lng: 67.05225,
    modes: ['PeoplesBus', 'LocalBus', 'Rickshaw', 'RideHail'],
    isHub: true,
  },
  {
    id: 'clifton-teen-talwar',
    name: 'Teen Talwar (Clifton)',
    urduName: 'تین تلوار کلفٹن',
    area: 'Peoples Bus R10',
    lat: 24.83386,
    lng: 67.03366,
    modes: ['PeoplesBus', 'LocalBus', 'Rickshaw', 'RideHail'],
    isHub: true,
  },
  {
    id: 'dolmen-clifton',
    name: 'Dolmen Mall Clifton',
    urduName: 'ڈولمن مال کلفٹن',
    area: 'R10 / EV-01',
    lat: 24.80205,
    lng: 67.03018,
    modes: ['PeoplesBus', 'LocalBus', 'Rickshaw', 'RideHail'],
    isHub: true,
  },
];

const STOP_BY_ID = new Map(KARACHI_STOPS.map((stop) => [stop.id, stop]));

export function getStopById(id: string): TransitStop | undefined {
  return STOP_BY_ID.get(id);
}

function coordsFor(stopIds: string[]): [number, number][] {
  return stopIds
    .map((id) => STOP_BY_ID.get(id))
    .filter((s): s is TransitStop => Boolean(s))
    .map((s) => [s.lat, s.lng]);
}

function namesFor(stopIds: string[]): string[] {
  return stopIds
    .map((id) => STOP_BY_ID.get(id))
    .filter((s): s is TransitStop => Boolean(s))
    .map((s) => s.name.split('(')[0].trim());
}

export const KARACHI_CORRIDORS: TransitCorridor[] = [
  {
    id: 'GL-BRT',
    name: 'Green Line BRT',
    shortCode: 'GL-BRT',
    mode: 'BRT',
    color: '#06b6d4',
    stopIds: [
      'abdullah-chowk',
      'power-house',
      'nagan-chowrangi',
      'board-office',
      'nazimabad-1',
      'lasbela-chowk',
      'numaish',
    ],
    polyline: coordsFor([
      'abdullah-chowk',
      'power-house',
      'nagan-chowrangi',
      'board-office',
      'nazimabad-1',
      'lasbela-chowk',
      'numaish',
    ]),
    baseHeadwayMins: 4,
    corridorNote: 'Dedicated elevated/median track — immune to outer-lane jams & light waterlogging',
  },
  {
    id: 'OL-BRT',
    name: 'Orange Line BRT & Feeder',
    shortCode: 'OL-BRT',
    mode: 'BRT',
    color: '#f59e0b',
    stopIds: ['naya-nazimabad', 'board-office'],
    polyline: coordsFor(['naya-nazimabad', 'board-office']),
    baseHeadwayMins: 6,
    corridorNote: 'Board Office transfer link to Naya Nazimabad IT Park',
  },
  {
    id: 'R2',
    name: 'Peoples Bus R2',
    shortCode: 'R2',
    mode: 'PeoplesBus',
    color: '#10b981',
    stopIds: [
      'power-house',
      'nagan-chowrangi',
      'gulshan-chowrangi',
      'gulshan-nipa',
      'drigh-road',
    ],
    polyline: coordsFor([
      'power-house',
      'nagan-chowrangi',
      'gulshan-chowrangi',
      'gulshan-nipa',
      'drigh-road',
    ]),
    baseHeadwayMins: 8,
    corridorNote: 'North Karachi → Gulshan → NIPA → Drigh Road',
  },
  {
    id: 'R3',
    name: 'Peoples Bus R3',
    shortCode: 'R3',
    mode: 'PeoplesBus',
    color: '#10b981',
    stopIds: ['board-office', 'civic-centre', 'karsaz', 'drigh-road', 'nursery', 'ftc'],
    polyline: coordsFor([
      'board-office',
      'civic-centre',
      'karsaz',
      'drigh-road',
      'nursery',
      'ftc',
    ]),
    baseHeadwayMins: 9,
    corridorNote: 'Board Office → Hasan Sq → Karsaz → Shahrah-e-Faisal',
  },
  {
    id: 'R4',
    name: 'Peoples Bus R4',
    shortCode: 'R4',
    mode: 'PeoplesBus',
    color: '#10b981',
    stopIds: ['power-house', 'nagan-chowrangi', 'numaish', 'saddar', 'tower'],
    polyline: coordsFor(['power-house', 'nagan-chowrangi', 'numaish', 'saddar', 'tower']),
    baseHeadwayMins: 10,
    corridorNote: 'Power House → Numaish → Saddar → Tower',
  },
  {
    id: 'R10',
    name: 'Peoples Bus R10',
    shortCode: 'R10',
    mode: 'PeoplesBus',
    color: '#10b981',
    stopIds: ['numaish', 'saddar', 'clifton-teen-talwar', 'dolmen-clifton'],
    polyline: coordsFor(['numaish', 'saddar', 'clifton-teen-talwar', 'dolmen-clifton']),
    baseHeadwayMins: 10,
    corridorNote: 'Numaish → Saddar → Teen Talwar → Dolmen Mall Clifton',
  },
];

export const SEEDED_HAZARDS: HazardReport[] = [
  {
    id: 'hz-lasbela',
    category: 'Traffic',
    severity: 'Medium',
    note: 'Outer lane congestion near Lasbela underpass; Green Line elevated track unaffected.',
    aiSummary: 'Outer lane congestion near Lasbela underpass; BRT elevated track clear.',
    lat: 24.8858,
    lng: 67.0345,
    timestamp: '2026-12-24T13:45:00.000Z',
    locationLabel: 'Lasbela Chowk',
    isSeeded: true,
    confirmations: 4,
  },
  {
    id: 'hz-gurumandir',
    category: 'Waterlogging',
    severity: 'High',
    note: 'Standing rainwater pooling near signal; expect 15–20 min slowdown for rickshaws & R4.',
    aiSummary: 'Standing rainwater near Gurumandir; 15–20 min road slowdown.',
    lat: 24.8808,
    lng: 67.0361,
    timestamp: '2026-12-24T13:30:00.000Z',
    locationLabel: 'Guru Mandir / Patel Para',
    isSeeded: true,
    confirmations: 9,
  },
  {
    id: 'hz-nipa',
    category: 'Crowd',
    severity: 'Low',
    note: 'Peak evening queue on University Rd feeder stop; next bus approx. 5 mins away.',
    aiSummary: 'Moderate boarding queue at NIPA; next Peoples Bus in 5 mins.',
    lat: 24.9176,
    lng: 67.097,
    timestamp: '2026-12-24T13:55:00.000Z',
    locationLabel: 'NIPA Chowrangi',
    isSeeded: true,
    confirmations: 3,
  },
  {
    id: 'hz-saddar',
    category: 'Traffic',
    severity: 'Medium',
    note: 'Market rush blocking inner curb lane; alight near main stop for faster transfer.',
    aiSummary: 'Market rush slowing Saddar inner lane; use main stop.',
    lat: 24.8621,
    lng: 67.0295,
    timestamp: '2026-12-24T14:00:00.000Z',
    locationLabel: 'Empress Market, Saddar',
    isSeeded: true,
    confirmations: 6,
  },
];

export const CONDITION_META: Record<
  ConditionMode,
  {
    label: string;
    shortLabel: string;
    surgeMultiplier: number;
    surfaceDelayBoost: number;
    notice?: string;
  }
> = {
  night: {
    label: 'Night Ops',
    shortLabel: 'Night',
    surgeMultiplier: 1.0,
    surfaceDelayBoost: 0,
    notice: undefined,
  },
  day: {
    label: 'Day Mode',
    shortLabel: 'Day',
    surgeMultiplier: 1.05,
    surfaceDelayBoost: 0.06,
    notice: 'Midday daylight traffic — steady headways across main BRT & Peoples Bus loops.',
  },
  rain: {
    label: 'Rain Alert',
    shortLabel: 'Rain',
    surgeMultiplier: 1.45,
    surfaceDelayBoost: 0.35,
    notice: 'Monsoon rain mode: +35% surface road slowdown & 1.45× ride-hail surge. Prefer elevated Green Line BRT.',
  },
  rush: {
    label: 'Rush Hour',
    shortLabel: 'Rush',
    surgeMultiplier: 1.3,
    surfaceDelayBoost: 0.28,
    notice: 'Peak evening rush: heavy congestion at Saddar, Lasbela & NIPA. 1.3× ride-hail surge active.',
  },
};

export function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const lat1 = (a[0] * Math.PI) / 180;
  const lat2 = (b[0] * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function estimateRoadKm(from: [number, number], to: [number, number]): number {
  return Math.max(1.2, Number((haversineKm(from, to) * 1.28).toFixed(1)));
}

export function calculateBrtFare(km: number): [number, number] {
  const single = Math.min(55, Math.max(15, Math.round(15 + Math.ceil(km / 2) * 2)));
  return [single, 55];
}

export function calculatePeoplesBusFare(km: number): [number, number] {
  return km <= 15 ? [50, 80] : [50, 120];
}

export function calculateRickshawFare(km: number, surge = 1): [number, number] {
  const low = Math.round((100 + km * 22) * surge);
  const high = Math.round((100 + km * 32) * surge);
  return [low, high];
}

export function calculateRideHailFares(
  km: number,
  surge = 1
): {
  bikeFarePkr: number;
  carFarePkr: number;
} {
  return {
    bikeFarePkr: Math.round(km * 23 * surge),
    carFarePkr: Math.round(km * 55 * surge),
  };
}

export function distanceToSegmentKm(
  point: [number, number],
  segStart: [number, number],
  segEnd: [number, number]
): number {
  const px = point[1];
  const py = point[0];
  const ax = segStart[1];
  const ay = segStart[0];
  const bx = segEnd[1];
  const by = segEnd[0];
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return haversineKm(point, segStart);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return haversineKm(point, [ay + t * dy, ax + t * dx]);
}

function buildTransitPath(origin: TransitStop, destination: TransitStop): {
  stopIds: string[];
  coords: [number, number][];
  corridorIds: string[];
  transfers: number;
} {
  if (origin.id === destination.id) {
    return {
      stopIds: [origin.id],
      coords: [[origin.lat, origin.lng]],
      corridorIds: [],
      transfers: 0,
    };
  }

  const adjacency = new Map<string, Array<{ nextId: string; corridorId: string }>>();
  for (const corridor of KARACHI_CORRIDORS) {
    for (let i = 0; i < corridor.stopIds.length - 1; i++) {
      const a = corridor.stopIds[i];
      const b = corridor.stopIds[i + 1];
      const listA = adjacency.get(a) ?? [];
      listA.push({ nextId: b, corridorId: corridor.id });
      adjacency.set(a, listA);

      const listB = adjacency.get(b) ?? [];
      listB.push({ nextId: a, corridorId: corridor.id });
      adjacency.set(b, listB);
    }
  }

  interface QueueItem {
    stopId: string;
    path: string[];
    corridors: string[];
    transfers: number;
  }

  const visited = new Map<string, number>();
  const queue: QueueItem[] = [
    { stopId: origin.id, path: [origin.id], corridors: [], transfers: 0 },
  ];

  let best: QueueItem | null = null;

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.stopId === destination.id) {
      if (
        !best ||
        current.path.length < best.path.length ||
        (current.path.length === best.path.length && current.transfers < best.transfers)
      ) {
        best = current;
      }
      continue;
    }

    if (current.path.length > 10) continue;

    const neighbors = adjacency.get(current.stopId) ?? [];
    for (const { nextId, corridorId } of neighbors) {
      if (current.path.includes(nextId)) continue;
      const lastCorridor = current.corridors[current.corridors.length - 1];
      const nextTransfers =
        lastCorridor && lastCorridor !== corridorId
          ? current.transfers + 1
          : current.transfers;
      const score = current.path.length * 10 + nextTransfers;
      const prevScore = visited.get(`${nextId}:${corridorId}`);
      if (prevScore !== undefined && prevScore <= score) continue;
      visited.set(`${nextId}:${corridorId}`, score);

      queue.push({
        stopId: nextId,
        path: [...current.path, nextId],
        corridors:
          lastCorridor === corridorId
            ? current.corridors
            : [...current.corridors, corridorId],
        transfers: nextTransfers,
      });
    }
  }

  if (best) {
    return {
      stopIds: best.path,
      coords: coordsFor(best.path),
      corridorIds: Array.from(new Set(best.corridors)),
      transfers: best.transfers,
    };
  }

  return {
    stopIds: [origin.id, destination.id],
    coords: [
      [origin.lat, origin.lng],
      [destination.lat, destination.lng],
    ],
    corridorIds: [],
    transfers: 1,
  };
}

function findDirectCorridor(
  originId: string,
  destId: string,
  mode?: 'BRT' | 'PeoplesBus'
): TransitCorridor | null {
  for (const corridor of KARACHI_CORRIDORS) {
    if (mode && corridor.mode !== mode) continue;
    if (corridor.stopIds.includes(originId) && corridor.stopIds.includes(destId)) {
      return corridor;
    }
  }
  return null;
}

function corridorSegmentStops(
  corridor: TransitCorridor,
  originId: string,
  destId: string
): string[] {
  const i = corridor.stopIds.indexOf(originId);
  const j = corridor.stopIds.indexOf(destId);
  if (i === -1 || j === -1) return corridor.stopIds;
  return i <= j
    ? corridor.stopIds.slice(i, j + 1)
    : corridor.stopIds.slice(j, i + 1).reverse();
}

function computeHazardImpact(
  polyline: [number, number][],
  hazards: HazardReport[],
  conditionBoost: number
): { nearHazards: HazardReport[]; penaltyRatio: number; delayStatus: DelayStatus } {
  const nearHazards: HazardReport[] = [];
  let penaltyRatio = conditionBoost;

  for (const hazard of hazards) {
    let minDist = Infinity;
    for (let i = 0; i < polyline.length - 1; i++) {
      const d = distanceToSegmentKm([hazard.lat, hazard.lng], polyline[i], polyline[i + 1]);
      if (d < minDist) minDist = d;
    }
    if (polyline.length === 1) {
      minDist = haversineKm([hazard.lat, hazard.lng], polyline[0]);
    }

    if (minDist <= 1.25) {
      nearHazards.push(hazard);
      const sevWeight =
        hazard.severity === 'High' ? 0.22 : hazard.severity === 'Medium' ? 0.12 : 0.05;
      const catBoost =
        hazard.category === 'Waterlogging' || hazard.category === 'Roadblock' ? 0.08 : 0;
      penaltyRatio += sevWeight + catBoost;
    }
  }

  const capped = Math.min(0.75, penaltyRatio);
  const delayStatus: DelayStatus =
    capped >= 0.25 ? 'Delayed' : capped >= 0.09 ? 'Moderate Delay' : 'On Time';

  return { nearHazards, penaltyRatio: capped, delayStatus };
}

function buildDirectRoadPolyline(
  origin: TransitStop,
  destination: TransitStop,
  curveOffset: number
): [number, number][] {
  const midLat = (origin.lat + destination.lat) / 2 + curveOffset;
  const midLng = (origin.lng + destination.lng) / 2 - curveOffset * 0.7;
  return [
    [origin.lat, origin.lng],
    [midLat, midLng],
    [destination.lat, destination.lng],
  ];
}

export function compareRoutes(
  originId: string,
  destinationId: string,
  hazards: HazardReport[] = SEEDED_HAZARDS,
  condition: ConditionMode = 'night'
): RouteComparisonResult {
  const origin = STOP_BY_ID.get(originId) ?? getStopById('nazimabad-1')!;
  const destination = STOP_BY_ID.get(destinationId) ?? getStopById('saddar')!;
  const meta = CONDITION_META[condition];

  const roadKm = estimateRoadKm([origin.lat, origin.lng], [destination.lat, destination.lng]);
  const graphPath = buildTransitPath(origin, destination);
  const roadHazard = computeHazardImpact(graphPath.coords, hazards, meta.surfaceDelayBoost);

  // 1. Green Line BRT (+ feeder if endpoint isn't directly on GL-BRT)
  const glDirect = findDirectCorridor(origin.id, destination.id, 'BRT');
  const glStopIds = glDirect
    ? corridorSegmentStops(glDirect, origin.id, destination.id)
    : graphPath.stopIds;
  const glCoords = coordsFor(glStopIds);
  const glCorridors = glDirect
    ? [glDirect.id]
    : graphPath.corridorIds.includes('GL-BRT')
      ? graphPath.corridorIds
      : ['GL-BRT', ...graphPath.corridorIds.slice(0, 1)];
  const brtRainBuffer = condition === 'rain' ? 2 : condition === 'rush' ? 1 : 0;
  const brtBaseMins = Math.max(
    8,
    Math.round((roadKm / 26) * 60 + (glDirect ? 4 : 9)) + brtRainBuffer
  );
  const brtFare = calculateBrtFare(roadKm);
  const brtTransfers = glDirect ? 0 : Math.max(1, graphPath.transfers);
  const brtOption: RouteOption = {
    id: 'opt-brt',
    mode: 'BRT',
    name: glDirect ? 'Green Line BRT (Direct)' : 'Green Line BRT + Transfer',
    subtitle: glDirect
      ? 'Dedicated track · Breeze card or ticket'
      : `Transfer via ${glCorridors.includes('GL-BRT') ? 'Numaish / Board Office' : 'feeder'}`,
    estimatedMinutes: brtBaseMins, // 0% surface jam penalty
    farePkrRange: brtFare,
    transfers: brtTransfers,
    delayStatus: 'On Time',
    coordinates: glCoords,
    badge: 'Best Value',
    corridorIds: glCorridors,
    stopIds: glStopIds,
    stopNames: namesFor(glStopIds),
    frequencyLabel: condition === 'rush' ? 'Every 3–5 mins' : 'Every 4–6 mins',
    distanceKm: roadKm,
    fareNote: 'Distance-based PKR 15–55 · Dedicated elevated lane',
    reliabilityScore: 96,
  };

  // 2. Peoples Bus / Pink Bus
  const pbDirect = findDirectCorridor(origin.id, destination.id, 'PeoplesBus');
  const pbStopIds = pbDirect
    ? corridorSegmentStops(pbDirect, origin.id, destination.id)
    : graphPath.stopIds;
  const pbCoords = coordsFor(pbStopIds);
  const pbCorridors = pbDirect
    ? [pbDirect.id]
    : graphPath.corridorIds.filter((c) => c.startsWith('R')).length > 0
      ? graphPath.corridorIds
      : ['R4'];
  const pbHazard = computeHazardImpact(pbCoords, hazards, meta.surfaceDelayBoost);
  const pbBaseMins = Math.round((roadKm / 18) * 60 + (pbDirect ? 5 : 10));
  const pbMins = Math.round(pbBaseMins * (1 + pbHazard.penaltyRatio * 0.65));
  const pbFare = calculatePeoplesBusFare(roadKm);
  const pbLabel = pbDirect ? `Peoples Bus ${pbDirect.shortCode}` : 'Peoples Bus / Pink Bus';
  const pbOption: RouteOption = {
    id: 'opt-peoples',
    mode: 'PeoplesBus',
    name: pbLabel,
    subtitle: 'Red / EV / Double-Decker · Pink Bus PKR 50',
    estimatedMinutes: Math.max(10, pbMins),
    farePkrRange: pbFare,
    transfers: pbDirect ? 0 : Math.max(1, graphPath.transfers),
    delayStatus: pbHazard.delayStatus,
    coordinates: pbCoords,
    badge: pbDirect ? '0 Transfers' : 'Pink Bus Option',
    corridorIds: pbCorridors,
    stopIds: pbStopIds,
    stopNames: namesFor(pbStopIds),
    frequencyLabel: condition === 'rain' ? 'Every 12–16 mins' : 'Every 8–10 mins',
    distanceKm: roadKm,
    fareNote: `Regular PKR ${pbFare[1]} (${roadKm <= 15 ? '≤15 km' : '>15 km'}) · Pink Bus PKR 50`,
    reliabilityScore: condition === 'rain' ? 68 : 82,
  };

  // 3. Auto Rickshaw / Bykea
  const rickshawCoords = buildDirectRoadPolyline(origin, destination, 0.0045);
  const rickshawHazard = computeHazardImpact(
    rickshawCoords,
    hazards,
    meta.surfaceDelayBoost * (condition === 'rain' ? 1.2 : 1)
  );
  const rickshawBaseMins = Math.round((roadKm / 17) * 60 + 4);
  const rickshawMins = Math.round(rickshawBaseMins * (1 + rickshawHazard.penaltyRatio));
  const rickshawFare = calculateRickshawFare(
    roadKm,
    condition === 'rain' ? 1.25 : condition === 'rush' ? 1.12 : 1
  );
  const rickshawOption: RouteOption = {
    id: 'opt-rickshaw',
    mode: 'Rickshaw',
    name: 'Auto Rickshaw / Bykea',
    subtitle:
      condition === 'rain'
        ? 'Exposed to rain & waterlogged roads'
        : 'Door-to-door · Subject to road traffic',
    estimatedMinutes: Math.max(9, rickshawMins),
    farePkrRange: rickshawFare,
    transfers: 0,
    delayStatus: rickshawHazard.delayStatus,
    coordinates: rickshawCoords,
    corridorIds: [],
    stopIds: [origin.id, destination.id],
    stopNames: [origin.name.split('(')[0].trim(), destination.name.split('(')[0].trim()],
    distanceKm: roadKm,
    fareNote:
      condition === 'rain'
        ? 'Base PKR 100 + PKR 22–32/km · Rain demand +25%'
        : 'Base PKR 100 + PKR 22–32/km',
    surgeLabel:
      condition === 'rain' ? 'Rain +25%' : condition === 'rush' ? 'Peak +12%' : undefined,
    reliabilityScore: condition === 'rain' ? 42 : 65,
  };

  // 4. Ride-Hail (Bike / Car)
  const rideCoords = buildDirectRoadPolyline(origin, destination, -0.0038);
  const rideHazard = computeHazardImpact(rideCoords, hazards, meta.surfaceDelayBoost);
  const { bikeFarePkr, carFarePkr } = calculateRideHailFares(roadKm, meta.surgeMultiplier);
  const bikeMins = Math.max(
    6,
    Math.round((roadKm / 27) * 60 * (1 + rideHazard.penaltyRatio * 0.45) + 3)
  );
  const carMins = Math.max(
    8,
    Math.round((roadKm / 21) * 60 * (1 + rideHazard.penaltyRatio * 0.85) + 4)
  );
  const rideOption: RouteOption = {
    id: 'opt-ridehail',
    mode: 'RideHail',
    name: 'Ride-Hail (Bike / Car)',
    subtitle: `Bike PKR ${bikeFarePkr} (${bikeMins}m) · Car PKR ${carFarePkr} (${carMins}m)`,
    estimatedMinutes: bikeMins,
    farePkrRange: [bikeFarePkr, carFarePkr],
    transfers: 0,
    delayStatus:
      rideHazard.delayStatus === 'Delayed' && condition !== 'rain'
        ? 'Moderate Delay'
        : rideHazard.delayStatus,
    coordinates: rideCoords,
    badge: 'Fastest',
    corridorIds: [],
    stopIds: [origin.id, destination.id],
    stopNames: [origin.name.split('(')[0].trim(), destination.name.split('(')[0].trim()],
    distanceKm: roadKm,
    fareNote:
      meta.surgeMultiplier > 1.05
        ? `Surge ${meta.surgeMultiplier.toFixed(2)}× active · Bike & AC Car`
        : 'Bike ~PKR 20–26/km · Car ~PKR 48–62/km',
    surgeLabel:
      meta.surgeMultiplier > 1.05 ? `${meta.surgeMultiplier.toFixed(2)}× Surge` : undefined,
    reliabilityScore: condition === 'rain' ? 58 : 80,
    rideHailDetail: {
      bikeFarePkr,
      carFarePkr,
      bikeMins,
      carMins,
    },
  };

  const co2SavedKg = Number(Math.max(0.2, roadKm * 0.105).toFixed(1));

  return {
    origin,
    destination,
    distanceKm: roadKm,
    co2SavedKg,
    carBaselineFarePkr: carFarePkr,
    options: [brtOption, pbOption, rickshawOption, rideOption],
    activeHazardCount: hazards.length,
    nearHazards: roadHazard.nearHazards,
    condition,
    conditionNotice: meta.notice,
    surgeMultiplier: meta.surgeMultiplier,
  };
}
