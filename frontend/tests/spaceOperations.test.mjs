import test from 'node:test';
import assert from 'node:assert/strict';
import { parseEnvironmentImport, validateEnvironmentEntries } from '../src/features/huggingface/spaces/utils/spaceEnvironmentImport.ts';
import { SpaceSseDecoder, appendSpaceLogs, LOG_LIMIT, LINE_LIMIT } from '../src/features/huggingface/spaces/utils/spaceLogStream.ts';

test('dotenv preserves literal values, quotes, comments, export, and multiline data', () => {
  const input = '# comment\r\nexport API_TOKEN="a#b"\r\nEMPTY=\r\nLITERAL=$HOME # comment\r\nML="line1\nline2"\r\nSINGLE=\'literal # x\'';
  assert.deepEqual(parseEnvironmentImport(input, 'env', 'SECRET').map(e => e.value),
    ['a#b', '', '$HOME', 'line1\nline2', 'literal # x']);
});

test('JSON handles map, array and grouped entries', () => {
  assert.deepEqual(parseEnvironmentImport('{"KEY":"value"}', 'json', 'VARIABLE'),
    [{kind: 'VARIABLE', key: 'KEY', value: 'value'}]);
  assert.deepEqual(parseEnvironmentImport('{"variables":{"APP_MODE":"prod"},"secrets":[{"key":"TOKEN","value":"private"}]}','json','SECRET').map(e => e.kind), ['VARIABLE','SECRET']);
  assert.equal(parseEnvironmentImport('{"X":"y","__proto__":"z"}','json','VARIABLE').length, 2);
});

test('rejects malicious or invalid inputs and duplicate keys without exposing values', () => {
  for (const input of ['{"X":"a","X":"b"}','{"X":123}','{"variables":{"X":"a"},"secrets":{"X":"b"}}','{"X":"a",}','{"X":"\\u0000"}','{"bad-name":"a"}'])
    assert.throws(() => parseEnvironmentImport(input, 'json', 'SECRET'));
  for (const input of ['X=1\nX=2', 'broken', 'X="unterminated', 'X="a" extra'])
    assert.throws(() => parseEnvironmentImport(input, 'env', 'SECRET'));
  assert.throws(() => validateEnvironmentEntries([{kind:'SECRET',key:'X',value:'x'.repeat(16385)}]));
  assert.throws(() => parseEnvironmentImport('X=' + 'x'.repeat(512*1024), 'env', 'SECRET'));
});

test('SSE events decode when split byte-by-byte, including UTF-8 characters', () => {
  const events = [];
  const decoder = new SpaceSseDecoder();
  const input = new TextEncoder().encode('event: line\r\ndata: {"text":"héllo 🌎"}\r\n\r\nevent: ready\ndata: {}\n\n');
  for (const byte of input) decoder.feed(Uint8Array.of(byte), event => events.push(event));
  assert.equal(events.length, 2);
  assert.equal(JSON.parse(events[0].data).text, 'héllo 🌎');
  assert.equal(events[1].event, 'ready');
});

test('log buffer and malformed event limits', () => {
  assert.equal(appendSpaceLogs('', 'x'.repeat(LOG_LIMIT + 50)).length, LOG_LIMIT);
  assert(appendSpaceLogs('', 'a\n'.repeat(LINE_LIMIT + 10)).split('\n').length <= LINE_LIMIT + 1);
  assert.throws(() => new SpaceSseDecoder().feed(new Uint8Array(600000).fill(65), () => {}));
});

test('variable JSON accepts booleans and numbers and preserves exact numeric spelling', () => {
  const values = parseEnvironmentImport('{"ENABLED":true,"DISABLED":false,"PORT":3306,"LARGE":900719925474099312345,"DECIMAL":1.2300,"EXP":-1E-10,"NEG_ZERO":-0,"TEXT":"true"}', 'json', 'VARIABLE');
  assert.deepEqual(values.map(row => row.value), ['true','false','3306','900719925474099312345','1.2300','-1E-10','-0','true']);
  for (const row of values) assert.equal(typeof row.value, 'string');
});

test('grouped and array imports normalize only variables, not secrets', () => {
  const entries = parseEnvironmentImport('{"variables":[{"key":"FEATURE_ENABLED","value":true},{"key":"PORT","value":7860}],"secrets":{"TOKEN":"00123"}}', 'json', 'SECRET');
  assert.deepEqual(entries, [
    {kind:'VARIABLE',key:'FEATURE_ENABLED',value:'true'},
    {kind:'VARIABLE',key:'PORT',value:'7860'},
    {kind:'SECRET',key:'TOKEN',value:'00123'},
  ]);
  for (const input of ['{"X":true}','{"X":42}','[{"key":"X","value":false}]','{"variables":{"Y":true},"secrets":{"X":123}}'])
    assert.throws(() => parseEnvironmentImport(input, 'json', 'SECRET'), /secret values must be strings/);
});

test('variable import still rejects invalid JSON, null, nested values and duplicate keys', () => {
  for (const input of ['{"X":null}','{"X":NaN}','{"X":Infinity}','{"X":01}','{"X":1.}','{"X":.5}','{"X":1e}','{"X":truefalse}','{"X":{"nested":true}}','{"X":[1]}','{"X":true,"X":false}','{"\\u0058":true,"X":false}','[{"key":"X","value":true,"other":1}]'])
    assert.throws(() => parseEnvironmentImport(input, 'json', 'VARIABLE'), undefined, input);
});

test('mixed Spring Boot configuration accepts feature flags, connection ports and strings', () => {
  const input = {
    POSTGRES_HOST: 'example.invalid', POSTGRES_PORT: '27210', POSTGRES_USER: 'user',
    KAFKA_USERNAME: 'user', MYSQL_HOST: 'example.invalid', MYSQL_PORT: '3306', MYSQL_USER: 'user',
    AIVEN_KAFKA_TOPICS_MUTATIONS_ENABLED: true,
    AIVEN_KAFKA_CONFIGURATION_MUTATIONS_ENABLED: true,
    AIVEN_KAFKA_CONFIGURATION_RETENTION_MUTATIONS_ENABLED: true,
    HOSTING_MANAGEMENT_ENABLED: true, AZURE_MANAGER_ENABLED: true,
    GOOGLE_CLIENT_ID: 'example', APP_ALLOWED_EMAIL: 'owner@example.invalid',
    APP_PUBLIC_ORIGIN: 'http://localhost:5173',
    APP_GOOGLE_REDIRECT_URI: 'http://localhost:8080/login/oauth2/code/google',
    APP_COOKIE_SECURE: false, APP_SESSION_TIMEOUT: '30m', APP_AUTH_SCHEMA_INIT: 'always',
  };
  assert.deepEqual(parseEnvironmentImport(JSON.stringify(input), 'json', 'VARIABLE'),
    Object.entries(input).map(([key,value])=>({kind:'VARIABLE',key,value:String(value)})));
});

import { SpaceLogBuffer, getLogLevel } from '../src/features/huggingface/spaces/utils/spaceLogBuffer.ts';
import { createLogIdleWatchdog, logReconnectDelay } from '../src/features/huggingface/spaces/utils/spaceLogStream.ts';

test('healthy stream heartbeats keep idle watchdog open without a fixed lifetime', t => {
  t.mock.timers.enable({apis:['setTimeout']});
  let aborted = 0;
  const watchdog = createLogIdleWatchdog(() => aborted++, 45_000);
  watchdog.touch();
  for (let i = 0; i < 360; i++) {
    t.mock.timers.tick(10_000);
    watchdog.touch();
  }
  assert.equal(aborted, 0, 'one hour of healthy heartbeats must not disconnect');
  t.mock.timers.tick(44_999);
  assert.equal(aborted, 0);
  t.mock.timers.tick(1);
  assert.equal(aborted, 1, 'silent connection must eventually be closed');
  watchdog.touch();
  watchdog.stop();
  t.mock.timers.tick(60_000);
  assert.equal(aborted, 1, 'cleanup must cancel the timer');
});

test('retry delays are bounded and respect rate limiting', () => {
  assert.equal(logReconnectDelay(0),1500);
  assert.equal(logReconnectDelay(1),3000);
  assert.equal(logReconnectDelay(100),30000);
  assert.equal(logReconnectDelay(0,429),30000);
});

test('colored buffer parses split ANSI foreground and severity, ignores control strings', () => {
  const buffer = new SpaceLogBuffer(10000,100);
  buffer.push('\x1b[3');
  buffer.push('1mERROR failed\x1b[0m\n');
  buffer.push('\x1b]8;;https://example.invalid\x07link text\x1b]8;;\x07\n');
  buffer.push('\x1b[38;2;12;34;56mINFO ok\x1b[0m\n');
  const lines = buffer.snapshot().lines;
  assert.equal(lines[0].text,'ERROR failed');
  assert.equal(lines[0].spans[0].color,'#f48771');
  assert.equal(getLogLevel(lines[0].text),'ERROR');
  assert.equal(lines[1].text,'link text');
  assert.equal(lines[2].spans[0].color,'#0c2238');
  assert.equal(getLogLevel(lines[2].text),'INFO');
  assert(!buffer.plain().includes('https://example.invalid'));
});

test('colored buffer retains stable row IDs and bounds output across reconnects', () => {
  const buffer = new SpaceLogBuffer(100,3);
  buffer.push('first\nsecond\n');
  const first = buffer.snapshot();
  buffer.push('third\n');
  assert.equal(buffer.snapshot().lines[0].id, first.lines[0].id);
  buffer.push('fourth\n');
  const next = buffer.snapshot();
  assert.equal(next.lines.length,3);
  assert.equal(next.lines[0].id,first.lines[1].id);
  assert.equal(next.dropped,1);
  assert.equal(next.truncated,true);
  assert.equal(buffer.plain(),'second\nthird\nfourth');
  buffer.reset();
  assert.equal(buffer.snapshot().lines.length,0);
});
