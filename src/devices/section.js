// -----------------------------------------------------------------------------
// Device type: SECTION (an arming zone of the alarm).
// Three features: "Armed" (full arming, controllable), "Partially armed"
// (controllable) and "Alarm triggered" (read-only). The state is only
// published from what the bridge reports (has_feedback), never optimistically.
// -----------------------------------------------------------------------------

import { DEVICE_FEATURE_CATEGORIES, DEVICE_FEATURE_TYPES } from '@gladysassistant/integration-sdk';
import { binaryFeature, range } from './common.js';

export const FEATURE = { ARMED: 'armed', PARTIAL: 'partial', TRIGGERED: 'triggered' };

export const section = {
  type: 'section',
  featureKeys: Object.values(FEATURE),
  platformIds: (config) => range(config.sections),

  buildDevice(gladys, id) {
    const ids = gladys.externalIds('section', String(id));
    const { SWITCH, SIREN } = DEVICE_FEATURE_CATEGORIES;
    return {
      name: `Jablotron section ${id}`,
      external_id: ids.device,
      features: [
        binaryFeature(ids, FEATURE.ARMED, 'Armed', SWITCH, DEVICE_FEATURE_TYPES.SWITCH.BINARY, {
          readOnly: false,
        }),
        binaryFeature(
          ids,
          FEATURE.PARTIAL,
          'Partially armed',
          SWITCH,
          DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          {
            readOnly: false,
          },
        ),
        binaryFeature(
          ids,
          FEATURE.TRIGGERED,
          'Alarm triggered',
          SIREN,
          DEVICE_FEATURE_TYPES.SIREN.BINARY,
          {
            readOnly: true,
          },
        ),
      ],
    };
  },

  // [featureKey, value] pairs for the current state of the link.
  states(link, id) {
    const current = link.state.sections[id];
    if (!current) {
      return [];
    }
    return [
      [FEATURE.ARMED, current.state === 'armed_away' ? 1 : 0],
      [FEATURE.PARTIAL, current.state === 'armed_partial' ? 1 : 0],
      [FEATURE.TRIGGERED, current.triggered ? 1 : 0],
    ];
  },

  onSetValue(link, id, featureKey, value) {
    if (featureKey === FEATURE.ARMED) {
      link.armSection(id, value === 1 ? 'away' : 'disarm');
    } else if (featureKey === FEATURE.PARTIAL) {
      link.armSection(id, value === 1 ? 'partial' : 'disarm');
    } else {
      throw new Error(`Feature ${featureKey} is read-only`);
    }
  },
};
