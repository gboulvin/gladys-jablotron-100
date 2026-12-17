// Device type: PG OUTPUT (programmable output of the control panel), an ON/OFF
// actuator.

import { DEVICE_FEATURE_CATEGORIES, DEVICE_FEATURE_TYPES } from '@gladysassistant/integration-sdk';
import { binaryFeature, range } from './common.js';

export const FEATURE = { ON_OFF: 'on-off' };

export const pgOutput = {
  type: 'pg-output',
  featureKeys: Object.values(FEATURE),
  platformIds: (config) => range(config.pg_outputs),

  buildDevice(gladys, id) {
    const ids = gladys.externalIds('pg-output', String(id));
    return {
      name: `Jablotron PG output ${id}`,
      external_id: ids.device,
      features: [
        binaryFeature(
          ids,
          FEATURE.ON_OFF,
          'On/Off',
          DEVICE_FEATURE_CATEGORIES.SWITCH,
          DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          { readOnly: false },
        ),
      ],
    };
  },

  states(link, id) {
    const on = link.state.pg[id];
    return on === undefined ? [] : [[FEATURE.ON_OFF, on ? 1 : 0]];
  },

  onSetValue(link, id, featureKey, value) {
    link.setPgOutput(id, value === 1);
  },
};
