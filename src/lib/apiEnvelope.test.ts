import test from 'node:test';
import assert from 'node:assert/strict';
import { extractApiData, shouldRetryQuery, validateApiEnvelope } from './apiEnvelope';

test('validateApiEnvelope returns valid envelope when success is true and data is defined', () => {
  const envelope = validateApiEnvelope<{ id: string }>({
    success: true,
    data: { id: '33333333-3333-4333-8333-333333333302' },
  });
  assert.equal(envelope.success, true);
  assert.equal(envelope.data.id, '33333333-3333-4333-8333-333333333302');
});

test('extractApiData allows null data (valid in TanStack Query v5) and empty arrays', () => {
  assert.equal(extractApiData<null>({ success: true, data: null }), null);
  assert.deepEqual(extractApiData<unknown[]>({ success: true, data: [] }), []);
});

test('validateApiEnvelope rejects HTML fallback strings (e.g. SPA index.html returned with 200)', () => {
  assert.throws(
    () => validateApiEnvelope('<!doctype html><html><body>PILLION</body></html>'),
    /Unexpected response from server/,
  );
});

test('validateApiEnvelope rejects empty strings, null, undefined, and arrays', () => {
  assert.throws(() => validateApiEnvelope(''));
  assert.throws(() => validateApiEnvelope(null));
  assert.throws(() => validateApiEnvelope(undefined));
  assert.throws(() => validateApiEnvelope([]));
});

test('validateApiEnvelope rejects envelopes with missing or undefined data', () => {
  assert.throws(() => validateApiEnvelope({ success: true }));
  assert.throws(() => validateApiEnvelope({ success: true, data: undefined }));
  assert.throws(() => validateApiEnvelope({}));
});

test('validateApiEnvelope surfaces backend error message when success is false', () => {
  assert.throws(
    () => validateApiEnvelope({ success: false, error: 'Ride not found.' }),
    /Ride not found\./,
  );
});

test('shouldRetryQuery skips retry for 400/401/403/404 and retries transient 5xx or network errors', () => {
  assert.equal(shouldRetryQuery(0, { response: { status: 404 } }), false);
  assert.equal(shouldRetryQuery(0, { response: { status: 401 } }), false);
  assert.equal(shouldRetryQuery(0, { response: { status: 403 } }), false);
  assert.equal(shouldRetryQuery(0, { response: { status: 502 } }), true);
  assert.equal(shouldRetryQuery(1, new Error('Unexpected response from server.')), true);
  assert.equal(shouldRetryQuery(2, new Error('Unexpected response from server.')), false);
});
