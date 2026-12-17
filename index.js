// -----------------------------------------------------------------------------
// Entry point of the Jablotron 100+ integration: SDK wiring only. The handlers
// are registered BEFORE connect(); the logic lives in src/.
//
// Environment variables provided by the Gladys supervisor (read by the SDK):
// GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN, GLADYS_INTEGRATION_SELECTOR.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { fireSceneEvents } from './src/events.js';
import { JablotronLink } from './src/jablotron.js';
import { buildDiscoveredDevices, publishStates, setFeatureValue } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated) and link to the bridge.
let config = normalizeConfig();
let link = null;

// --- Discovery ---------------------------------------------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
});

// --- Command: the user acts on a controllable feature ------------------------
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  if (!link) {
    throw new Error('The Jablotron bridge is not configured');
  }
  // The new state is published when the bridge confirms it (has_feedback).
  await setFeatureValue(gladys, config, link, device, feature, value);
});

// --- Scene actions and dashboard widgets --------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config, link }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config, link }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config, link }),
    );
  }
}

// --- Bridge link ---------------------------------------------------------------
function stopLink() {
  link?.stop();
  link?.removeAllListeners();
  link = null;
}

function startLink() {
  stopLink();
  if (!config.host) {
    logger.info('No bridge host configured yet');
    return;
  }
  const current = new JablotronLink({ host: config.host, port: config.port });
  current.on('change', async (changes) => {
    try {
      await publishStates(gladys, config, current);
      await fireSceneEvents(gladys, changes);
    } catch (err) {
      logger.error('Publishing the bridge changes failed', err);
    }
    refreshWidgets(gladys);
  });
  current.on('connection', (connected) => {
    gladys.setConnectionStatus(connected, connected ? undefined : bridgeDown()).catch(() => {});
    refreshWidgets(gladys);
  });
  link = current;
  current.start();
}

const bridgeDown = () => ({
  en: 'The Jablotron bridge is unreachable.',
  fr: 'Le pont Jablotron est injoignable.',
  de: 'Die Jablotron-Bridge ist nicht erreichbar.',
  es: 'El puente de Jablotron no es accesible.',
});

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  // Upsert by external_id: the number of sections / outputs / sensors may change.
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  startLink();
  refreshWidgets(gladys);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
    startLink();
    refreshWidgets(gladys);
    if (!config.host) {
      await gladys.setConnectionStatus(false, {
        en: 'Fill in the bridge address in the configuration.',
        fr: "Renseignez l'adresse du pont dans la configuration.",
        de: 'Tragen Sie die Bridge-Adresse in der Konfiguration ein.',
        es: 'Introduzca la dirección del puente en la configuración.',
      });
    }
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Die Initialisierung ist fehlgeschlagen, siehe Integrationsprotokoll.',
        es: 'La inicialización falló, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

// --- Graceful shutdown -------------------------------------------------------
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  stopLink();
});

logger.info('Starting the Jablotron 100+ integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
