// -----------------------------------------------------------------------------
// Link to the Jablotron 100+ control panel.
//
// The control panel itself speaks a binary protocol over USB, which a sandboxed
// container cannot open. The integration therefore talks to a small BRIDGE on
// the local network (a serial/USB-to-TCP gateway sitting next to the panel)
// over a plain TCP socket, one JSON object per line:
//
//   bridge -> integration
//     {"type":"section","id":1,"state":"armed_away","triggered":false}
//         state: disarmed | armed_away | armed_partial
//     {"type":"pg","id":2,"on":true}
//     {"type":"sensor","id":3,"active":true,"problem":false}
//     {"type":"alert","kind":"tamper","section":1}      (section optional)
//   integration -> bridge
//     {"type":"arm","section":1,"mode":"away"}          mode: away|partial|disarm
//     {"type":"pg","id":2,"on":true}
//     {"type":"sync"}                                   resend every state
//
// The access code stays on the bridge: it never reaches Gladys.
// -----------------------------------------------------------------------------

import net from 'node:net';
import { EventEmitter } from 'node:events';
import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'jablotron' });

export const SECTION_STATES = ['disarmed', 'armed_away', 'armed_partial'];
export const ALERT_KINDS = [
  'intrusion',
  'tamper',
  'fire',
  'panic',
  'power',
  'battery',
  'wrong_code',
  'other',
];
export const ARM_MODES = ['away', 'partial', 'disarm'];

const RETRY_MS = 5_000;
const MAX_LINE_LENGTH = 16_384;

export function createState() {
  return { sections: {}, pg: {}, sensors: {} };
}

const isId = (id) => Number.isInteger(id) && id >= 1 && id <= 99;

/**
 * Apply one message of the bridge to the state. Pure but for the mutation of
 * `state`. Returns the list of changes (only REAL transitions, so a repeated
 * frame fires nothing), or an empty list for an invalid message.
 */
export function applyMessage(state, message) {
  if (!message || typeof message !== 'object') {
    return [];
  }
  switch (message.type) {
    case 'section': {
      if (!isId(message.id) || !SECTION_STATES.includes(message.state)) {
        return [];
      }
      const previous = state.sections[message.id];
      const current = { state: message.state, triggered: message.triggered === true };
      state.sections[message.id] = current;
      if (
        previous &&
        previous.state === current.state &&
        previous.triggered === current.triggered
      ) {
        return [];
      }
      return [{ kind: 'section', id: message.id, previous, current }];
    }
    case 'pg': {
      if (!isId(message.id) || typeof message.on !== 'boolean') {
        return [];
      }
      const previous = state.pg[message.id];
      state.pg[message.id] = message.on;
      return previous === message.on ? [] : [{ kind: 'pg', id: message.id, current: message.on }];
    }
    case 'sensor': {
      if (!isId(message.id)) {
        return [];
      }
      const previous = state.sensors[message.id];
      const current = { active: message.active === true, problem: message.problem === true };
      state.sensors[message.id] = current;
      if (previous && previous.active === current.active && previous.problem === current.problem) {
        return [];
      }
      return [{ kind: 'sensor', id: message.id, previous, current }];
    }
    case 'alert': {
      const kind = ALERT_KINDS.includes(message.kind) ? message.kind : 'other';
      const section = isId(message.section) ? message.section : undefined;
      // An alert is an event, not a state: always reported.
      return [{ kind: 'alert', alertKind: kind, section }];
    }
    default:
      return [];
  }
}

/**
 * Persistent TCP link to the bridge, reconnecting by itself.
 * Events: 'change' (changes[]), 'connection' (boolean).
 * `connect` is injectable so the tests never open a socket.
 */
export class JablotronLink extends EventEmitter {
  constructor({ host, port, connect = net.connect, retryMs = RETRY_MS } = {}) {
    super();
    this.host = host;
    this.port = port;
    this.connectSocket = connect;
    this.retryMs = retryMs;
    this.state = createState();
    this.connected = false;
    this.socket = null;
    this.timer = null;
    this.stopped = true;
    this.buffer = '';
  }

  start() {
    this.stopped = false;
    this.open();
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.timer);
    this.timer = null;
    this.socket?.destroy();
    this.socket = null;
    this.setConnected(false);
  }

  setConnected(value) {
    if (this.connected !== value) {
      this.connected = value;
      this.emit('connection', value);
    }
  }

  open() {
    this.buffer = '';
    const socket = this.connectSocket({ host: this.host, port: this.port });
    this.socket = socket;
    socket.setEncoding?.('utf8');
    socket.on('connect', () => {
      logger.info(`Connected to the bridge ${this.host}:${this.port}`);
      this.setConnected(true);
      this.send({ type: 'sync' });
    });
    socket.on('data', (chunk) => this.onData(chunk));
    // 'close' always follows 'error': one place to schedule the retry.
    socket.on('error', (err) => logger.warn(`Bridge socket error: ${err.message}`));
    socket.on('close', () => {
      if (this.socket !== socket) {
        return;
      }
      this.socket = null;
      this.setConnected(false);
      if (!this.stopped) {
        this.timer = setTimeout(() => this.open(), this.retryMs);
        this.timer.unref?.();
      }
    });
  }

  onData(chunk) {
    this.buffer += chunk;
    let index = this.buffer.indexOf('\n');
    while (index !== -1) {
      const line = this.buffer.slice(0, index).trim();
      this.buffer = this.buffer.slice(index + 1);
      if (line) {
        this.onLine(line);
      }
      index = this.buffer.indexOf('\n');
    }
    if (this.buffer.length > MAX_LINE_LENGTH) {
      // A bridge that never ends its line is misbehaving: drop the garbage.
      this.buffer = '';
    }
  }

  onLine(line) {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      logger.debug('Ignoring a bridge line that is not JSON');
      return;
    }
    const changes = applyMessage(this.state, message);
    if (changes.length > 0) {
      this.emit('change', changes);
    }
  }

  /** Send a command to the bridge. Throws when the link is down. */
  send(message) {
    if (!this.connected || !this.socket) {
      throw new Error('The Jablotron bridge is not connected');
    }
    this.socket.write(`${JSON.stringify(message)}\n`);
  }

  armSection(section, mode) {
    if (!isId(section) || !ARM_MODES.includes(mode)) {
      throw new Error(`Invalid arming request: section ${section}, mode ${mode}`);
    }
    this.send({ type: 'arm', section, mode });
  }

  setPgOutput(id, on) {
    if (!isId(id)) {
      throw new Error(`Invalid PG output: ${id}`);
    }
    this.send({ type: 'pg', id, on: Boolean(on) });
  }

  sync() {
    this.send({ type: 'sync' });
  }
}
