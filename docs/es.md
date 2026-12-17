# Jablotron 100+

Alarma Jablotron 100+: armado por sección, sensores, salidas PG y alertas

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Jablotron 100+** y pulse **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

La integración habla con un **puente** de su red local (transporte: local, sin nube). La central Jablotron 100+ usa un protocolo binario por USB que el contenedor aislado no puede abrir: el puente se sitúa junto a la central, guarda el código de acceso y expone la central como líneas JSON por TCP.

Indique:

- la **dirección** y el **puerto** del puente (8099 por defecto);
- el número de **secciones**, **salidas PG** y **sensores** a crear (su número en la central es su identificador).

El código de acceso nunca sale del puente. El protocolo del puente es un objeto JSON por línea. Desde el puente: `{"type":"section","id":1,"state":"armed_away","triggered":false}` (`disarmed`, `armed_away`, `armed_partial`), `{"type":"pg","id":2,"on":true}`, `{"type":"sensor","id":3,"active":true,"problem":false}`, `{"type":"alert","kind":"tamper","section":1}`. Hacia el puente: `{"type":"arm","section":1,"mode":"away"}` (`away`, `partial`, `disarm`), `{"type":"pg","id":2,"on":true}`, `{"type":"sync"}`.

## Uso

Lance una búsqueda y añada los dispositivos: cada sección tiene **Armada**, **Armada parcialmente** y **Alarma activada**, cada salida PG un interruptor, cada sensor **Activado** y **Problema**. Los estados aparecen cuando el puente los confirma.

## Escenas y paneles

- **Disparadores**: alarma activada, armado de sección modificado, alerta notificada (sabotaje, incendio, red, código erróneo...).
- **Acciones**: armar o desarmar una sección, conmutar una salida PG, actualizar los estados.
- **Widget** _Estado de la alarma_: conexión, estado de cada sección y botón **Desarmar todo**.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-jablotron-100/issues).
