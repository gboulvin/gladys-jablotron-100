// Device type: SENSOR (a detector or contact of the system). Two read-only
// features: "Triggered" (open, motion...) and "Problem" (tamper, low battery).

import { DEVICE_FEATURE_CATEGORIES, DEVICE_FEATURE_TYPES } from '@gladysassistant/integration-sdk';
import { binaryFeature, range } from './common.js';

export const FEATURE = { ACTIVE: 'active', PROBLEM: 'problem' };

export const sensor = {
  type: 'sensor',
  featureKeys: Object.values(FEATURE),
  platformIds: (config) => range(config.sensors),

  buildDevice(gladys, id) {
    const ids = gladys.externalIds('sensor', String(id));
    return {
      name: `Jablotron sensor ${id}`,
      external_id: ids.device,
      features: [
        binaryFeature(
          ids,
          FEATURE.ACTIVE,
          'Triggered',
          DEVICE_FEATURE_CATEGORIES.OPENING_SENSOR,
          DEVICE_FEATURE_TYPES.SENSOR.BINARY,
          { readOnly: true },
        ),
        binaryFeature(
          ids,
          FEATURE.PROBLEM,
          'Problem',
          DEVICE_FEATURE_CATEGORIES.TAMPER,
          DEVICE_FEATURE_TYPES.TAMPER.BINARY,
          { readOnly: true },
        ),
      ],
    };
  },

  states(link, id) {
    const current = link.state.sensors[id];
    return current
      ? [
          [FEATURE.ACTIVE, current.active ? 1 : 0],
          [FEATURE.PROBLEM, current.problem ? 1 : 0],
        ]
      : [];
  },
};
