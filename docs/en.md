# Jablotron 100+

Jablotron 100+ alarm: arming by section, sensors, PG outputs, alerts

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Jablotron 100+** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

The integration talks to a **bridge** on your local network (transport: local, no cloud). The Jablotron 100+ control panel speaks a binary protocol over USB, which the sandboxed container cannot open: the bridge sits next to the panel, keeps the access code, and exposes the panel as JSON lines over TCP.

Fill in:

- **Bridge address** and **port** (8099 by default);
- the number of **sections**, **PG outputs** and **sensors** to create (their number on the panel is their identifier).

The access code never leaves the bridge. The bridge protocol is one JSON object per line. From the bridge: `{"type":"section","id":1,"state":"armed_away","triggered":false}` (`disarmed`, `armed_away`, `armed_partial`), `{"type":"pg","id":2,"on":true}`, `{"type":"sensor","id":3,"active":true,"problem":false}`, `{"type":"alert","kind":"tamper","section":1}`. To the bridge: `{"type":"arm","section":1,"mode":"away"}` (`away`, `partial`, `disarm`), `{"type":"pg","id":2,"on":true}`, `{"type":"sync"}`.

## Usage

Run a scan, then add the devices: each section has **Armed**, **Partially armed** and **Alarm triggered** features, each PG output an on/off switch, each sensor **Triggered** and **Problem** features. States are shown once the bridge confirms them.

## Scenes and dashboards

- **Triggers**: alarm triggered, section arming changed, alert reported (tamper, fire, power, wrong code...).
- **Actions**: arm or disarm a section, switch a PG output, refresh the states.
- **Widget** _Alarm status_: connection, state of each section and a **Disarm all** button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-jablotron-100/issues).
