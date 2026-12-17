import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { JablotronLink, applyMessage, createState } from '../src/jablotron.js';

class FakeSocket extends EventEmitter {
  written = [];
  setEncoding() {}
  write(data) {
    this.written.push(JSON.parse(data));
  }
  destroy() {
    this.emit('close');
  }
}

function startLink(t) {
  const sockets = [];
  const link = new JablotronLink({
    host: 'bridge.local',
    port: 8099,
    retryMs: 1000,
    connect: () => {
      const socket = new FakeSocket();
      sockets.push(socket);
      return socket;
    },
  });
  t.after(() => link.stop());
  link.start();
  return { link, sockets };
}

test('applyMessage reports transitions only', () => {
  const state = createState();
  const msg = { type: 'section', id: 1, state: 'armed_away' };
  assert.equal(applyMessage(state, msg).length, 1, 'first report');
  assert.equal(applyMessage(state, msg).length, 0, 'repeated frame');
  const [change] = applyMessage(state, { ...msg, triggered: true });
  assert.equal(change.previous.triggered, false);
  assert.equal(change.current.triggered, true);
});

test('applyMessage ignores invalid messages', () => {
  const state = createState();
  for (const bad of [
    null,
    'x',
    { type: 'section', id: 0, state: 'armed_away' },
    { type: 'section', id: 1, state: 'weird' },
    { type: 'pg', id: 1, on: 'yes' },
    { type: 'sensor', id: 'a' },
    { type: 'nope' },
  ]) {
    assert.deepEqual(applyMessage(state, bad), []);
  }
  assert.deepEqual(state, createState());
});

test('an unknown alert kind becomes "other", an alert is always reported', () => {
  const state = createState();
  const msg = { type: 'alert', kind: 'ufo', section: 2 };
  assert.deepEqual(applyMessage(state, msg), [{ kind: 'alert', alertKind: 'other', section: 2 }]);
  assert.equal(applyMessage(state, msg).length, 1);
});

test('the link syncs on connection, parses split lines and emits changes', (t) => {
  const { link, sockets } = startLink(t);
  const changes = [];
  link.on('change', (c) => changes.push(...c));
  sockets[0].emit('connect');
  assert.equal(link.connected, true);
  assert.deepEqual(sockets[0].written, [{ type: 'sync' }]);

  sockets[0].emit('data', '{"type":"pg","id":2,');
  sockets[0].emit('data', '"on":true}\nnot json\n{"type":"sensor","id":3,"active":true}\n');
  assert.equal(link.state.pg[2], true);
  assert.deepEqual(link.state.sensors[3], { active: true, problem: false });
  assert.equal(changes.length, 2);
});

test('commands are sent as JSON lines and refused while disconnected', (t) => {
  const { link, sockets } = startLink(t);
  assert.throws(() => link.armSection(1, 'away'), /not connected/);
  sockets[0].emit('connect');
  link.armSection(1, 'partial');
  link.setPgOutput(4, true);
  assert.deepEqual(sockets[0].written.slice(1), [
    { type: 'arm', section: 1, mode: 'partial' },
    { type: 'pg', id: 4, on: true },
  ]);
  assert.throws(() => link.armSection(1, 'explode'), /Invalid/);
});

test('the link reconnects after a loss, and stop() ends it', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { link, sockets } = startLink(t);
  sockets[0].emit('connect');
  sockets[0].emit('close');
  assert.equal(link.connected, false);
  t.mock.timers.tick(1000);
  assert.equal(sockets.length, 2, 'a new socket is opened');
  link.stop();
  t.mock.timers.tick(5000);
  assert.equal(sockets.length, 2, 'no reconnection once stopped');
});
