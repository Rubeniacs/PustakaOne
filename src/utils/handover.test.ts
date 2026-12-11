import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildHandoverSelection,
  CAMPUS_SAFE_ZONES,
  CHECKIN_STATUS_META,
  DROP_POINT_ZONES,
  DROPOFF_TIME_SLOT,
  formatHandoverSummary,
  getZonesForMode,
  HANDOVER_TIME_SLOTS,
} from './handover.ts';

test('getZonesForMode prepends owner preferred meetup spot without duplicates', () => {
  const withCustom = getZonesForMode('meetup', 'Gazebo FT');
  assert.equal(withCustom[0], 'Gazebo FT');
  assert.equal(withCustom.length, CAMPUS_SAFE_ZONES.length + 1);

  const existing = getZonesForMode('meetup', CAMPUS_SAFE_ZONES[0]);
  assert.equal(existing.length, CAMPUS_SAFE_ZONES.length);

  const dropoffs = getZonesForMode('dropoff', 'Gazebo FT');
  assert.deepEqual(dropoffs, [...DROP_POINT_ZONES]);
});

test('buildHandoverSelection enforces flexible slot for dropoff and formats summary', () => {
  const dropoff = buildHandoverSelection(
    'dropoff',
    DROP_POINT_ZONES[0],
    HANDOVER_TIME_SLOTS[0]
  );
  assert.equal(dropoff.timeSlot, DROPOFF_TIME_SLOT);
  assert.ok(formatHandoverSummary(dropoff).startsWith('Drop-Point · '));

  const meetup = buildHandoverSelection(
    'meetup',
    CAMPUS_SAFE_ZONES[1],
    HANDOVER_TIME_SLOTS[1]
  );
  assert.equal(meetup.timeSlot, HANDOVER_TIME_SLOTS[1]);
  assert.ok(formatHandoverSummary(meetup).includes(CAMPUS_SAFE_ZONES[1]));
  assert.ok(CHECKIN_STATUS_META.dropped_off.label.includes('Drop-Point'));
});
