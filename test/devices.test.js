import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  buildDiscoveredDevices,
  findDevice,
  publishStates,
  setFeatureValue,
} from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { JablotronLink } from '../src/jablotron.js';

const config = normalizeConfig({ host: 'h', sections: 2, pg_outputs: 2, sensors: 1 });

function fakeLink() {
  const sent = [];
  const link = new JablotronLink({ host: 'h', port: 1 });
  link.connected = true;
  link.socket = { write: (data) => sent.push(JSON.parse(data)) };
  return { link, sent };
}

test('one device per configured section, PG output and sensor', () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, config);
  assert.equal(devices.length, 5);
  assert.equal(new Set(devices.map((d) => d.external_id)).size, 5, 'unique external ids');
});

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, 5);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(feature[column], undefined, `${feature.external_id}: ${column}`);
      }
      assert.ok(feature.min <= feature.max);
    }
  }
});

test('external ids depend on the panel position only', () => {
  const gladys = createFakeGladys();
  const [a] = buildDiscoveredDevices(gladys, config);
  const [b] = buildDiscoveredDevices(gladys, normalizeConfig({ sections: 5 }));
  assert.equal(a.external_id, b.external_id);
});

test('no devices when nothing is configured', () => {
  const gladys = createFakeGladys();
  const none = normalizeConfig({ sections: 0 });
  assert.deepEqual(buildDiscoveredDevices(gladys, none), []);
});

test('states reported by the bridge are published', async () => {
  const gladys = createFakeGladys();
  const { link } = fakeLink();
  link.onLine('{"type":"section","id":1,"state":"armed_partial","triggered":true}');
  link.onLine('{"type":"pg","id":2,"on":true}');
  link.onLine('{"type":"sensor","id":1,"active":true,"problem":true}');
  await publishStates(gladys, config, link);
  assert.ok(gladys.fake.states.length === 6, 'section (3) + pg (1) + sensor (2) published');
  assert.ok(gladys.fake.states.some((s) => s.state === 1));
});

test('commands are routed to the bridge, never published optimistically', async () => {
  const gladys = createFakeGladys();
  const { link, sent } = fakeLink();
  const devices = buildDiscoveredDevices(gladys, config);
  const sectionDevice = devices[0];
  const [armed, partial, triggered] = sectionDevice.features;

  await setFeatureValue(gladys, config, link, sectionDevice, armed, 1);
  await setFeatureValue(gladys, config, link, sectionDevice, partial, 1);
  await setFeatureValue(gladys, config, link, sectionDevice, armed, 0);
  await assert.rejects(
    setFeatureValue(gladys, config, link, sectionDevice, triggered, 1),
    /read-only/,
  );
  const pgDevice = devices.find((d) => d.name.includes('PG output 2'));
  await setFeatureValue(gladys, config, link, pgDevice, pgDevice.features[0], 1);

  assert.deepEqual(sent, [
    { type: 'arm', section: 1, mode: 'away' },
    { type: 'arm', section: 1, mode: 'partial' },
    { type: 'arm', section: 1, mode: 'disarm' },
    { type: 'pg', id: 2, on: true },
  ]);
  assert.equal(gladys.fake.states.length, 0);
});

test('commands on unknown or read-only devices fail', async () => {
  const gladys = createFakeGladys();
  const { link } = fakeLink();
  const sensorDevice = buildDiscoveredDevices(gladys, config).at(-1);
  await assert.rejects(
    setFeatureValue(gladys, config, link, sensorDevice, sensorDevice.features[0], 1),
  );
  await assert.rejects(setFeatureValue(gladys, config, link, { external_id: 'nope' }, {}, 1));
  assert.equal(findDevice(gladys, config, { external_id: 'nope' }), undefined);
});
