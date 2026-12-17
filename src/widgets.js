// -----------------------------------------------------------------------------
// Dashboard widget: the alarm at a glance. Content is declarative (no HTML);
// the core renders it with its own theme and translations.
// get(gladys, { settings, language, units, config, link }) and
// action(gladys, { actionKey, params, settings, config, link }), registered by
// index.js with onWidgetGet / onWidgetAction.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'widgets' });

export const ALARM_STATUS_WIDGET = 'alarm_status';
const ACTIONS = { DISARM_ALL: 'disarm_all' };

const SECTION_STATUS = {
  disarmed: {
    value: { en: 'Disarmed', fr: 'Désarmée', de: 'Unscharf', es: 'Desarmada' },
    color: WIDGET_COLORS.SUCCESS,
  },
  armed_away: {
    value: { en: 'Armed', fr: 'Armée', de: 'Scharf', es: 'Armada' },
    color: WIDGET_COLORS.PRIMARY,
  },
  armed_partial: {
    value: {
      en: 'Partially armed',
      fr: 'Armée partiellement',
      de: 'Teilscharf',
      es: 'Armada parcialmente',
    },
    color: WIDGET_COLORS.INFO,
  },
};
const TRIGGERED = {
  value: { en: 'ALARM', fr: 'ALARME', de: 'ALARM', es: 'ALARMA' },
  color: WIDGET_COLORS.DANGER,
};
const UNKNOWN = {
  value: { en: 'Unknown', fr: 'Inconnu', de: 'Unbekannt', es: 'Desconocido' },
  color: WIDGET_COLORS.NEUTRAL,
};

function sectionStatus(current) {
  if (!current) {
    return UNKNOWN;
  }
  return current.triggered ? TRIGGERED : (SECTION_STATUS[current.state] ?? UNKNOWN);
}

export const WIDGETS = {
  [ALARM_STATUS_WIDGET]: {
    async get(gladys, { config, link }) {
      logger.debug(`onWidgetGet <- ${ALARM_STATUS_WIDGET}`);
      const connected = Boolean(link?.connected);
      const items = [
        {
          label: { en: 'Connection', fr: 'Connexion', de: 'Verbindung', es: 'Conexión' },
          icon: 'wifi',
          value: connected
            ? { en: 'Connected', fr: 'Connectée', de: 'Verbunden', es: 'Conectada' }
            : { en: 'Disconnected', fr: 'Déconnectée', de: 'Getrennt', es: 'Desconectada' },
          color: connected ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
        },
      ];
      for (let id = 1; id <= config.sections; id += 1) {
        items.push({
          label: {
            en: `Section ${id}`,
            fr: `Section ${id}`,
            de: `Bereich ${id}`,
            es: `Sección ${id}`,
          },
          icon: 'shield',
          ...sectionStatus(link?.state.sections[id]),
        });
      }
      const components = [{ type: 'status', items }];
      if (config.sections > 0) {
        components.push({
          type: 'button',
          label: {
            en: 'Disarm all',
            fr: 'Tout désarmer',
            de: 'Alles unscharf schalten',
            es: 'Desarmar todo',
          },
          icon: 'shield-off',
          style: 'danger',
          action: { key: ACTIONS.DISARM_ALL, params: {} },
        });
      }
      // The states change with the bridge: index.js nudges the widget on every
      // change, the TTL is a safety net.
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config, link }) {
      logger.info(`onWidgetAction <- ${ALARM_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.DISARM_ALL) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      if (!link) {
        throw new Error('The Jablotron bridge is not configured');
      }
      for (let id = 1; id <= config.sections; id += 1) {
        link.armSection(id, 'disarm');
      }
      return {
        en: 'Disarm request sent.',
        fr: 'Demande de désarmement envoyée.',
        de: 'Anforderung zum Unscharfschalten gesendet.',
        es: 'Solicitud de desarme enviada.',
      };
    },
  },
};

/** Ask the core to re-pull every widget now (fire-and-forget, rate-limited). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
