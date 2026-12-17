// Helpers shared by the device types.

export const range = (count) => Array.from({ length: count }, (_, i) => i + 1);

/**
 * A feature carries `name`, `min`, `max`, `read_only` and `has_feedback`
 * even where they mean nothing: Gladys stores them NOT NULL.
 */
export function binaryFeature(ids, key, name, category, type, { readOnly }) {
  return {
    name,
    external_id: ids.feature(key),
    category,
    type,
    min: 0,
    max: 1,
    read_only: readOnly,
    has_feedback: true,
    keep_history: true,
  };
}
