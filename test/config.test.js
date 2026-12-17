import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, normalizeConfig } from '../src/config.js';

test('defaults apply to an empty config', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('numbers sent as strings are converted and clamped', () => {
  const config = normalizeConfig({
    host: ' 10.0.0.5 ',
    port: '9000',
    sections: '99',
    pg_outputs: '-3',
    sensors: 'x',
  });
  assert.equal(config.host, '10.0.0.5');
  assert.equal(config.port, 9000);
  assert.equal(config.sections, 15);
  assert.equal(config.pg_outputs, 0);
  assert.equal(config.sensors, DEFAULT_CONFIG.sensors);
});
