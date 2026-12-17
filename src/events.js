// -----------------------------------------------------------------------------
// Scene triggers: "this happened". They are fired from the changes the bridge
// reports. Only real TRANSITIONS fire (a repeated frame or the first sync
// after a (re)connection is not an event): the core admits 300 events/minute.
// `data` is flat; only the keys declared in the trigger's `fields` (filters)
// and `variables` are kept by the core.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'events' });

// Trigger keys, as declared in the manifest `scene_triggers`. Keys are forever.
export const TRIGGERS = {
  ALARM_TRIGGERED: 'alarm_triggered',
  SECTION_STATE_CHANGED: 'section_state_changed',
  ALERT: 'alert',
};

export const SCENE_TRIGGER_KEYS = Object.values(TRIGGERS);

/** Translate the bridge changes into scene events (pure). */
export function eventsFromChanges(gladys, changes) {
  const events = [];
  for (const change of changes) {
    if (change.kind === 'section' && change.previous) {
      const device = gladys.externalIds('section', String(change.id)).device;
      if (change.previous.state !== change.current.state) {
        events.push([
          TRIGGERS.SECTION_STATE_CHANGED,
          { device, section: change.id, state: change.current.state },
        ]);
      }
      if (change.current.triggered && !change.previous.triggered) {
        events.push([TRIGGERS.ALARM_TRIGGERED, { device, section: change.id }]);
      }
    } else if (change.kind === 'alert') {
      const data = { kind: change.alertKind };
      if (change.section !== undefined) {
        data.section = change.section;
        data.device = gladys.externalIds('section', String(change.section)).device;
      }
      events.push([TRIGGERS.ALERT, data]);
    }
  }
  return events;
}

export async function fireSceneEvents(gladys, changes) {
  for (const [key, data] of eventsFromChanges(gladys, changes)) {
    try {
      await gladys.publishSceneEvent(key, data);
    } catch (err) {
      logger.error(`Scene event ${key} failed`, err);
    }
  }
}
