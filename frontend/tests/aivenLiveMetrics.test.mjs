import { test } from 'node:test';
import assert from 'node:assert/strict';
import { capacityEstimate, latestPoint, isStale, chartSegments, formatMeasurement } from '../src/features/aiven/services/utils/aivenLiveMetrics.utils.ts';

test('capacity math uses actual percentage and rejects invalid measurements', () => {
  assert.deepEqual(capacityEstimate(25, 4), { used: 1, remaining: 3 });
  assert.deepEqual(capacityEstimate(0, 4), { used: 0, remaining: 4 });
  assert.equal(capacityEstimate(null, 4), null);
  assert.equal(capacityEstimate(120, 4), null);
  assert.equal(capacityEstimate(50, null), null);
});
test('latest sample remains null when Aiven stops reporting a value', () => {
  const latest = latestPoint({ label: 'node', points: [{ timestamp: 1000, value: 0 }, { timestamp: 2000, value: null }] });
  assert.equal(latest.value, null);
  assert.equal(isStale(latest, 'hour', 2000), true);
  assert.equal(isStale({ timestamp: 1000, value: 0 }, 'hour', 1100), false);
  assert.equal(isStale({ timestamp: 1000, value: 0 }, 'hour', 122000), true);
});
test('chart segments do not connect null readings or manufacture zero', () => {
  const segments = chartSegments([{ timestamp: 0, value: 0 }, { timestamp: 1000, value: null }, { timestamp: 2000, value: 75 }], 0, 2000, 100);
  assert.equal(segments.length, 2);
  assert.match(segments[0], /^M 8.00 90.00$/);
  assert.equal(formatMeasurement(null, '%'), '—');
  assert.equal(formatMeasurement(0, '%'), '0%');
  assert.equal(formatMeasurement(1024, 'B/s'), '1 KiB/s');
});
