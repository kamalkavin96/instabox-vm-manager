import test from 'node:test';
import assert from 'node:assert/strict';
import { resourceKinds, resourcePath, isValidCreateName, validInteger, formatResourceValue } from '../src/features/aiven/services/utils/managedResources.utils.ts';

test('only supported service types get resource tabs', () => {
  assert.deepEqual(resourceKinds('PG'), ['databases', 'users']);
  assert.deepEqual(resourceKinds('mysql'), ['databases', 'users']);
  assert.deepEqual(resourceKinds('kafka'), ['topics', 'users']);
  assert.deepEqual(resourceKinds('opensearch'), ['indexes', 'users']);
  assert.deepEqual(resourceKinds('valkey'), ['users']);
  assert.deepEqual(resourceKinds('redis'), ['users']);
  assert.deepEqual(resourceKinds('unknown'), []);
});
test('reserved and malformed names are not creatable', () => {
  assert.equal(isValidCreateName('databases', 'analytics'), true);
  assert.equal(isValidCreateName('databases', 'defaultdb'), false);
  assert.equal(isValidCreateName('databases', 'x'.repeat(41)), false);
  assert.equal(isValidCreateName('topics', 'orders.v1'), true);
  for (const value of ['__consumer_offsets', '*', '../orders', 'a,b', 'connect-offsets']) {
    assert.equal(isValidCreateName('topics', value), false);
  }
  assert.equal(isValidCreateName('users', 'avnadmin'), false);
  assert.equal(isValidCreateName('indexes', 'logs'), false);
});
test('Kafka numeric validation is bounded and resource paths are encoded', () => {
  assert.equal(validInteger('3', 100), true);
  for (const value of ['', '0', '-1', '1.5', '1e2', '101']) assert.equal(validInteger(value, 100), false);
  assert.equal(resourcePath('a/b', 'topics'), 'aiven/services/a%2Fb/resources/topics');
  assert.equal(formatResourceValue('size', '1024'), '1 KB');
  assert.equal(formatResourceValue('docs', '0'), '0');
  assert.equal(formatResourceValue('health'), '—');
});
