import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { ALARM_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { JablotronLink } from '../src/jablotron.js';

const gladys = createFakeGladys();
const widget = WIDGETS[ALARM_STATUS_WIDGET];
const config = normalizeConfig({ host: 'h', sections: 3 });

function link() {
  const sent = [];
  const l = new JablotronLink({ host: 'h', port: 1 });
  l.connected = true;
  l.socket = { write: (d) => sent.push(JSON.parse(d)) };
  l.sent = sent;
  return l;
}

const get = (cfg, l) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg, link: l });

test('the content is rendered exactly as sent', async () => {
  const l = link();
  l.onLine('{"type":"section","id":1,"state":"armed_away"}');
  l.onLine('{"type":"section","id":2,"state":"disarmed","triggered":true}');
  assert.deepEqual(validateWidgetContent(await get(config, l)), []);
  assert.deepEqual(validateWidgetContent(await get(config, null)), []);
});

test('the widget shows each section, and an alarm in danger color', async () => {
  const l = link();
  l.onLine('{"type":"section","id":2,"state":"armed_away","triggered":true}');
  const content = await get(config, l);
  const items = content.components[0].items;
  assert.equal(items.length, 4, 'connection + 3 sections');
  assert.equal(items[2].color, 'danger');
  assert.equal(items[1].color, 'neutral', 'unknown until reported');
});

test('without sections there is no disarm button', async () => {
  const content = await get(normalizeConfig({ sections: 0 }), link());
  assert.ok(!content.components.some((c) => c.type === 'button'));
});

test('the disarm button disarms every section', async () => {
  const l = link();
  const toast = await widget.action(gladys, {
    actionKey: 'disarm_all',
    params: {},
    config,
    link: l,
  });
  assert.equal(l.sent.length, 3);
  assert.ok(l.sent.every((m) => m.mode === 'disarm'));
  assert.ok(toast.en);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', config, link: l }), /Unknown/);
  await assert.rejects(
    widget.action(gladys, { actionKey: 'disarm_all', config, link: null }),
    /not configured/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fake = createFakeGladys();
  refreshWidgets(fake);
  assert.deepEqual(fake.fake.widgetRefreshes, [ALARM_STATUS_WIDGET]);
});
