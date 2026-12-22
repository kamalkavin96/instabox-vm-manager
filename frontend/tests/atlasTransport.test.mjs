import test from 'node:test';
import assert from 'node:assert/strict';
import {isPrivateTransport} from '../src/features/mongodb-atlas/common/api/atlasOrigin.ts';

test('secrets use HTTPS or local development endpoints', () => {
  for (const base of ['https://example.org','http://localhost:8080','http://[::1]','http://127.0.0.1']) {
    assert.equal(isPrivateTransport('/api/v1', base), true);
  }
});

test('rejects remote HTTP, embedded credentials and deceptive localhost prefixes', () => {
  for (const url of ['http://localhost.example.org','http://example.org','https://user:pass@example.org','ftp://localhost']) {
    assert.equal(isPrivateTransport(url, 'https://example.org'), false);
  }
});
