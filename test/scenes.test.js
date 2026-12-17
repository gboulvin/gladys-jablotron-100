import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { SCENE_TRIGGER_KEYS, TRIGGERS, eventsFromChanges, fireSceneEvents } from '../src/events.js';
import { applyMessage, createState } from '../src/jablotron.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const gladys = createFakeGladys();
const sectionOne = gladys.externalIds('section', '1').device;

function fakeLink() {
  const sent = [];
  return {
    sent,
    armSection: (s, m) => sent.push(['arm', s, m]),
    setPgOutput: (i, o) => sent.push(['pg', i, o]),
    sync: () => sent.push(['sync']),
  };
}

test('the first report of a section fires nothing, later transitions do', () => {
  const state = createState();
  const first = applyMessage(state, { type: 'section', id: 1, state: 'disarmed' });
  assert.deepEqual(eventsFromChanges(gladys, first), []);
  const armed = applyMessage(state, { type: 'section', id: 1, state: 'armed_away' });
  assert.deepEqual(eventsFromChanges(gladys, armed), [
    [TRIGGERS.SECTION_STATE_CHANGED, { device: sectionOne, section: 1, state: 'armed_away' }],
  ]);
  const alarm = applyMessage(state, {
    type: 'section',
    id: 1,
    state: 'armed_away',
    triggered: true,
  });
  assert.deepEqual(eventsFromChanges(gladys, alarm), [
    [TRIGGERS.ALARM_TRIGGERED, { device: sectionOne, section: 1 }],
  ]);
  const same = applyMessage(state, {
    type: 'section',
    id: 1,
    state: 'armed_away',
    triggered: true,
  });
  assert.deepEqual(eventsFromChanges(gladys, same), []);
});

test('alerts are published as scene events and respect the declared data keys', async () => {
  const fake = createFakeGladys();
  await fireSceneEvents(
    fake,
    applyMessage(createState(), { type: 'alert', kind: 'tamper', section: 2 }),
  );
  await fireSceneEvents(fake, applyMessage(createState(), { type: 'alert', kind: 'fire' }));
  assert.equal(fake.fake.sceneEvents.length, 2);
  assert.equal(fake.fake.sceneEvents[0].key, TRIGGERS.ALERT);
  const declared = manifest.scene_triggers.find((t) => t.key === 'alert');
  const allowed = new Set([...declared.fields, ...declared.variables].map((f) => f.key));
  for (const key of Object.keys(fake.fake.sceneEvents[0].data)) {
    assert.ok(allowed.has(key), `"${key}" is neither a field nor a variable of the trigger`);
  }
});

test('every trigger is declared', () => {
  assert.deepEqual(
    manifest.scene_triggers.map((t) => t.key).sort(),
    [...SCENE_TRIGGER_KEYS].sort(),
  );
});

test('scene actions drive the link and return their declared outputs', async () => {
  const link = fakeLink();
  assert.deepEqual(
    await SCENE_ACTIONS.arm_section(gladys, { fields: { section: 2, mode: 'partial' }, link }),
    { sent: true },
  );
  assert.deepEqual(
    await SCENE_ACTIONS.set_pg_output(gladys, { fields: { output: 3, state: 'off' }, link }),
    { sent: true },
  );
  assert.deepEqual(await SCENE_ACTIONS.refresh_states(gladys, { link }), { sent: true });
  assert.deepEqual(link.sent, [['arm', 2, 'partial'], ['pg', 3, false], ['sync']]);
  for (const action of manifest.scene_actions) {
    assert.deepEqual(
      action.outputs.map((o) => o.key),
      ['sent'],
    );
  }
});

test('scene actions fail cleanly without a bridge or with a bad mode', async () => {
  await assert.rejects(
    SCENE_ACTIONS.arm_section(gladys, { fields: { section: 1, mode: 'away' }, link: null }),
    /not configured/,
  );
  await assert.rejects(
    SCENE_ACTIONS.arm_section(gladys, { fields: { section: 1, mode: 'x' }, link: fakeLink() }),
    /Unknown mode/,
  );
});
