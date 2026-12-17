# Jablotron 100+

Jablotron 100+ Alarm: Bereiche scharf schalten, Sensoren, PG-Ausgänge, Alarme

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Jablotron 100+** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container startet: Die Integration erscheint in der Liste.

## Konfiguration

Die Integration spricht mit einer **Bridge** in Ihrem lokalen Netzwerk (Transport: lokal, keine Cloud). Die Jablotron-100+-Zentrale nutzt ein binäres USB-Protokoll, das der isolierte Container nicht öffnen kann: Die Bridge steht neben der Zentrale, behält den Zugangscode und stellt die Zentrale als JSON-Zeilen über TCP bereit.

Tragen Sie ein:

- **Bridge-Adresse** und **Port** (standardmäßig 8099);
- die Anzahl der anzulegenden **Bereiche**, **PG-Ausgänge** und **Sensoren** (ihre Nummer in der Zentrale ist ihre Kennung).

Der Zugangscode verlässt die Bridge nie. Das Bridge-Protokoll ist ein JSON-Objekt pro Zeile. Von der Bridge: `{"type":"section","id":1,"state":"armed_away","triggered":false}` (`disarmed`, `armed_away`, `armed_partial`), `{"type":"pg","id":2,"on":true}`, `{"type":"sensor","id":3,"active":true,"problem":false}`, `{"type":"alert","kind":"tamper","section":1}`. An die Bridge: `{"type":"arm","section":1,"mode":"away"}` (`away`, `partial`, `disarm`), `{"type":"pg","id":2,"on":true}`, `{"type":"sync"}`.

## Verwendung

Starten Sie eine Suche und fügen Sie dann die Geräte hinzu: Jeder Bereich hat **Scharf**, **Teilscharf** und **Alarm ausgelöst**, jeder PG-Ausgang einen Schalter, jeder Sensor **Ausgelöst** und **Problem**. Zustände erscheinen, sobald die Bridge sie bestätigt.

## Szenen und Dashboards

- **Auslöser**: Alarm ausgelöst, Scharfschaltung geändert, Meldung gemeldet (Sabotage, Feuer, Strom, falscher Code ...).
- **Aktionen**: Bereich scharf/unscharf schalten, PG-Ausgang schalten, Zustände aktualisieren.
- **Widget** _Alarmstatus_: Verbindung, Zustand jedes Bereichs und Schaltfläche **Alles unscharf schalten**.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-jablotron-100/issues).
