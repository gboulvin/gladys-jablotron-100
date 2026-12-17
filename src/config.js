// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. This module provides the defaults and normalizes the received
// object, so the rest of the code never has to deal with `undefined`.
// -----------------------------------------------------------------------------

// Limits of a Jablotron 100+ system (JA-101 to JA-107 control panels).
export const MAX_SECTIONS = 15;
export const MAX_PG_OUTPUTS = 32;
export const MAX_SENSORS = 50;

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  // Address of the bridge exposing the control panel on the local network
  // (see docs). Empty until the user fills it in.
  host: '',
  port: 8099,
  sections: 1,
  pg_outputs: 0,
  sensors: 0,
};

function integerIn(value, fallback, min, max) {
  const number = Number(value ?? fallback);
  if (!Number.isFinite(number)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.trunc(number)));
}

/**
 * Merge the user config with the defaults and force the types (a form can
 * send numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    host: String(raw.host ?? DEFAULT_CONFIG.host).trim(),
    port: integerIn(raw.port, DEFAULT_CONFIG.port, 1, 65535),
    sections: integerIn(raw.sections, DEFAULT_CONFIG.sections, 0, MAX_SECTIONS),
    pg_outputs: integerIn(raw.pg_outputs, DEFAULT_CONFIG.pg_outputs, 0, MAX_PG_OUTPUTS),
    sensors: integerIn(raw.sensors, DEFAULT_CONFIG.sensors, 0, MAX_SENSORS),
  };
}
