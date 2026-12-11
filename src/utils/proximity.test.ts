import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateDistanceMeters,
  CAMPUS_ZONE_COORDINATES,
  createLocationVerificationProof,
  DEFAULT_MEETUP_RADIUS_METERS,
  evaluateMeetupProximity,
  formatDistanceLabel,
  resolveMeetupZoneCoordinate,
} from './proximity';

test('calculateDistanceMeters computes accurate Haversine distances', () => {
  const fasilkom = CAMPUS_ZONE_COORDINATES[0];
  assert.equal(calculateDistanceMeters(fasilkom, fasilkom), 0);

  // ~111m per 0.001 deg latitude
  const approx111m = calculateDistanceMeters(fasilkom, {
    lat: fasilkom.lat + 0.001,
    lng: fasilkom.lng,
  });
  assert.ok(approx111m >= 105 && approx111m <= 118);
});

test('resolveMeetupZoneCoordinate maps campus zone names cleanly', () => {
  const bukit = resolveMeetupZoneCoordinate('Perpustakaan Kampus Bukit');
  assert.equal(bukit.campus, 'Bukit Besar');

  const perpus = resolveMeetupZoneCoordinate('Loket Perpustakaan');
  assert.ok(perpus.label.toLowerCase().includes('perpustakaan'));

  const custom = resolveMeetupZoneCoordinate('Gazebo Fakultas Teknik');
  assert.equal(custom.label, 'Gazebo Fakultas Teknik');
});

test('evaluateMeetupProximity classifies at_spot, nearby, approaching, and far accurately', () => {
  const target = CAMPUS_ZONE_COORDINATES[0];

  // Exact same spot -> verified within radius
  const atSpot = evaluateMeetupProximity(
    { lat: target.lat + 0.0001, lng: target.lng },
    target.label
  );
  assert.equal(atSpot.withinRadius, true);
  assert.equal(atSpot.proximityTier, 'at_spot');
  assert.ok(atSpot.distanceMeters <= DEFAULT_MEETUP_RADIUS_METERS);

  // ~150m away -> nearby, not yet verified
  const nearby = evaluateMeetupProximity(
    { lat: target.lat + 0.0014, lng: target.lng },
    target.label
  );
  assert.equal(nearby.withinRadius, false);
  assert.equal(nearby.proximityTier, 'nearby');

  // Bukit Besar vs Indralaya -> far (>25 km)
  const bukit = CAMPUS_ZONE_COORDINATES.find((z) => z.campus === 'Bukit Besar')!;
  const far = evaluateMeetupProximity(bukit, target.label);
  assert.equal(far.withinRadius, false);
  assert.equal(far.proximityTier, 'far');
  assert.ok(far.distanceLabel.includes('km'));
});

test('formatDistanceLabel and createLocationVerificationProof format outputs cleanly', () => {
  assert.equal(formatDistanceLabel(18), '18 m');
  assert.equal(formatDistanceLabel(1450), '1,5 km');

  const proof = createLocationVerificationProof({
    zoneLabel: 'Lobby Fasilkom (Indralaya)',
    distanceMeters: 12.4,
    source: 'gps',
    accuracyMeters: 8.7,
  });
  assert.equal(proof.distanceMeters, 12);
  assert.equal(proof.accuracyMeters, 9);
  assert.equal(proof.source, 'gps');
  assert.ok(proof.verifiedAt.endsWith('WIB'));
});
