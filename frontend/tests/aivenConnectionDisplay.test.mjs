import test from 'node:test';
import assert from 'node:assert/strict';
import { connectionPath, displayedValue, SECRET_MASK, REVEAL_TIMEOUT_MS } from '../src/features/aiven/services/utils/connectionDisplay.utils.ts';

test('connection URL encodes identifiers', () => {
  assert.equal(connectionPath('abc/def?#'), 'aiven/services/abc%2Fdef%3F%23/connection');
});
test('secret metadata never renders even if it accidentally contains a value', () => {
  assert.equal(displayedValue({ sensitive: true, available: true, value: 'not-for-display' }), SECRET_MASK);
  assert.equal(displayedValue({ sensitive: true, available: true, value: null }, 'explicitly-revealed'), 'explicitly-revealed');
});
test('unavailable and ordinary fields are distinguished', () => {
  assert.equal(displayedValue({ sensitive: true, available: false, value: null }), 'Not synchronized');
  assert.equal(displayedValue({ sensitive: false, available: true, value: 'database.example' }), 'database.example');
  assert.equal(REVEAL_TIMEOUT_MS, 30000);
});
