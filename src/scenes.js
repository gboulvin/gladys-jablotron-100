// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Declared in the
// manifest `scene_actions`, handled here by `key`, registered by index.js.
// `fields` arrive resolved and validated; the returned object holds the
// declared `outputs`. Throwing fails THIS action only.
// Never fire a scene event as a consequence of an action: a scene bound to it
// would loop (the bridge feedback fires events by itself).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { ARM_MODES } from './jablotron.js';

const logger = createLogger({ name: 'scenes' });

function requireLink(link) {
  if (!link) {
    throw new Error('The Jablotron bridge is not configured');
  }
  return link;
}

export const SCENE_ACTIONS = {
  async arm_section(gladys, { fields, link }) {
    logger.info(`Scene action arm_section <- section ${fields.section}, ${fields.mode}`);
    if (!ARM_MODES.includes(fields.mode)) {
      throw new Error(`Unknown mode: ${fields.mode}`);
    }
    requireLink(link).armSection(Number(fields.section), fields.mode);
    return { sent: true };
  },

  async set_pg_output(gladys, { fields, link }) {
    logger.info(`Scene action set_pg_output <- output ${fields.output}, ${fields.state}`);
    requireLink(link).setPgOutput(Number(fields.output), fields.state === 'on');
    return { sent: true };
  },

  async refresh_states(gladys, { link }) {
    logger.info('Scene action refresh_states');
    requireLink(link).sync();
    return { sent: true };
  },
};
