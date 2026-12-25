import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KARACHI_CORRIDORS,
  KARACHI_STOPS,
  SEEDED_HAZARDS,
  calculateBrtFare,
  calculatePeoplesBusFare,
  compareRoutes,
  estimateRoadKm,
  haversineKm,
} from './karachi-routes';

test('contains all 19 verified Karachi stops and 6 corridors', () => {
  assert.equal(KARACHI_STOPS.length, 19);
  assert.equal(KARACHI_CORRIDORS.length, 6);
  assert.equal(SEEDED_HAZARDS.length, 4);
  const ids = new Set(KARACHI_STOPS.map((s) => s.id));
  assert.equal(ids.has('naya-nazimabad'), true);
  assert.equal(ids.has('dolmen-clifton'), true);
  assert.equal(ids.has('abdullah-chowk'), true);
});

test('fare tiers follow official Karachi calibration', () => {
  assert.deepEqual(calculateBrtFare(1), [17, 55]);
  assert.deepEqual(calculateBrtFare(30), [45, 55]);
  assert.deepEqual(calculateBrtFare(50), [55, 55]);

  assert.deepEqual(calculatePeoplesBusFare(11.4), [50, 80]);
  assert.deepEqual(calculatePeoplesBusFare(15), [50, 80]);
  assert.deepEqual(calculatePeoplesBusFare(16), [50, 120]);
});

test('distance math applies 1.28x arterial road detour factor', () => {
  const straight = haversineKm([24.89976, 67.03044], [24.8621, 67.02949]);
  const road = estimateRoadKm([24.89976, 67.03044], [24.8621, 67.02949]);
  assert.ok(road >= straight * 1.2);
});

test('compareRoutes returns 4 options with stop itinerary and BRT immune to road delays', () => {
  const result = compareRoutes('nazimabad-1', 'saddar', SEEDED_HAZARDS, 'night');
  assert.equal(result.options.length, 4);
  const brt = result.options.find((o) => o.mode === 'BRT');
  const pb = result.options.find((o) => o.mode === 'PeoplesBus');
  const rickshaw = result.options.find((o) => o.mode === 'Rickshaw');
  const ride = result.options.find((o) => o.mode === 'RideHail');

  assert.ok(brt && pb && rickshaw && ride);
  assert.equal(brt.delayStatus, 'On Time');
  assert.equal(brt.badge, 'Best Value');
  assert.equal(ride.badge, 'Fastest');
  assert.ok(brt.stopNames.length >= 2);
  assert.ok(brt.farePkrRange[0] <= 55);
  assert.ok(rickshaw.farePkrRange[1] > brt.farePkrRange[1]);
  assert.ok(result.co2SavedKg > 0);
  assert.ok(brt.coordinates.length >= 2);
});

test('rain and rush hour modes increase surface delays and ride-hail surge while BRT remains On Time', () => {
  const night = compareRoutes('nazimabad-1', 'saddar', SEEDED_HAZARDS, 'night');
  const rain = compareRoutes('nazimabad-1', 'saddar', SEEDED_HAZARDS, 'rain');
  const rush = compareRoutes('nazimabad-1', 'saddar', SEEDED_HAZARDS, 'rush');

  const nightRide = night.options.find((o) => o.mode === 'RideHail')!;
  const rainRide = rain.options.find((o) => o.mode === 'RideHail')!;
  const rushRide = rush.options.find((o) => o.mode === 'RideHail')!;

  const nightRick = night.options.find((o) => o.mode === 'Rickshaw')!;
  const rainRick = rain.options.find((o) => o.mode === 'Rickshaw')!;

  const rainBrt = rain.options.find((o) => o.mode === 'BRT')!;

  assert.ok(rainRide.farePkrRange[1] > nightRide.farePkrRange[1]);
  assert.ok(rushRide.farePkrRange[1] > nightRide.farePkrRange[1]);
  assert.ok(rainRick.estimatedMinutes > nightRick.estimatedMinutes);
  assert.equal(rainBrt.delayStatus, 'On Time');
  assert.ok(rain.conditionNotice?.includes('Monsoon'));
});
