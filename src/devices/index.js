// -----------------------------------------------------------------------------
// Device registry. The devices are generated from the configuration: one per
// section, PG output and sensor position declared by the user. Each type
// (section.js, pgOutput.js, sensor.js) exposes:
//   - type, platformIds(config), buildDevice(gladys, id)
//   - states(link, id): [featureKey, value] pairs of the current state
//   - onSetValue(link, id, featureKey, value) (optional): a user command
// External ids come from `gladys.externalIds(type, id)`: the id is the
// position on the control panel, which never changes for a given device.
// -----------------------------------------------------------------------------

import { section } from './section.js';
import { pgOutput } from './pgOutput.js';
import { sensor } from './sensor.js';

export const DEVICE_TYPES = [section, pgOutput, sensor];

function entries(gladys, config) {
  return DEVICE_TYPES.flatMap((deviceType) =>
    deviceType.platformIds(config).map((id) => ({
      deviceType,
      id,
      device: deviceType.buildDevice(gladys, id),
    })),
  );
}

/** Discovery payload for Gladys (all devices). */
export function buildDiscoveredDevices(gladys, config) {
  return entries(gladys, config).map((entry) => entry.device);
}

/** Find the type and position of a device from its external_id. */
export function findDevice(gladys, config, device) {
  return entries(gladys, config).find((entry) => entry.device.external_id === device.external_id);
}

/** Publish the state of every feature the bridge has reported. */
export async function publishStates(gladys, config, link) {
  for (const { deviceType, id, device } of entries(gladys, config)) {
    for (const [featureKey, value] of deviceType.states(link, id)) {
      const featureId = gladys.externalIds(deviceType.type, String(id)).feature(featureKey);
      if (device.features.some((feature) => feature.external_id === featureId)) {
        await gladys.publishState(featureId, value);
      }
    }
  }
}

/** Run a user command on a feature. Throws when it cannot be done. */
export async function setFeatureValue(gladys, config, link, device, feature, value) {
  const entry = findDevice(gladys, config, device);
  if (!entry || typeof entry.deviceType.onSetValue !== 'function') {
    throw new Error(`No command handler for ${device.external_id}`);
  }
  const ids = gladys.externalIds(entry.deviceType.type, String(entry.id));
  const featureKey = entry.deviceType.featureKeys.find(
    (key) => ids.feature(key) === feature.external_id,
  );
  if (!featureKey) {
    throw new Error(`Unknown feature ${feature.external_id}`);
  }
  return entry.deviceType.onSetValue(link, entry.id, featureKey, value);
}
