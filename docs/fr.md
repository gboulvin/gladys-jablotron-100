# Jablotron 100+

Alarme Jablotron 100+ : armement par section, capteurs, sorties PG, alertes

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Jablotron 100+** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

L'intégration dialogue avec un **pont** de votre réseau local (transport : local, pas de cloud). La centrale Jablotron 100+ parle un protocole binaire en USB, que le conteneur isolé ne peut pas ouvrir : le pont se place à côté de la centrale, garde le code d'accès et expose la centrale en lignes JSON sur TCP.

Renseignez :

- l'**adresse** et le **port** du pont (8099 par défaut) ;
- le nombre de **sections**, de **sorties PG** et de **capteurs** à créer (leur numéro sur la centrale est leur identifiant).

Le code d'accès ne quitte jamais le pont. Le protocole du pont est un objet JSON par ligne. Du pont : `{"type":"section","id":1,"state":"armed_away","triggered":false}` (`disarmed`, `armed_away`, `armed_partial`), `{"type":"pg","id":2,"on":true}`, `{"type":"sensor","id":3,"active":true,"problem":false}`, `{"type":"alert","kind":"tamper","section":1}`. Vers le pont : `{"type":"arm","section":1,"mode":"away"}` (`away`, `partial`, `disarm`), `{"type":"pg","id":2,"on":true}`, `{"type":"sync"}`.

## Utilisation

Lancez une recherche, puis ajoutez les appareils : chaque section a les fonctions **Armée**, **Armée partiellement** et **Alarme déclenchée**, chaque sortie PG un interrupteur, chaque capteur **Déclenché** et **Problème**. Les états s'affichent quand le pont les confirme.

## Scènes et tableaux de bord

- **Déclencheurs** : alarme déclenchée, armement d'une section modifié, alerte signalée (sabotage, incendie, secteur, code erroné...).
- **Actions** : armer ou désarmer une section, commuter une sortie PG, rafraîchir les états.
- **Widget** _État de l'alarme_ : connexion, état de chaque section et bouton **Tout désarmer**.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-jablotron-100/issues).
