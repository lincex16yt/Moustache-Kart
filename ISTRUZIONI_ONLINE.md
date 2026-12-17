# Moustache Kart GP - Online beta

Questa è una **prima prova multiplayer**, non ancora una versione definitiva.

## Avvio su un computer
1. Installa Node.js (versione LTS) e apri un terminale nella cartella estratta.
2. Esegui `npm install`.
3. Esegui `npm start`.
4. Apri `http://localhost:3000` in due schede del browser.
5. Nella prima scheda inserisci il nome e premi **CREA STANZA**.
6. Nella seconda inserisci un altro nome e il **codice stanza**, poi premi **ENTRA**.
7. Nella prima scheda premi **AVVIA GARA (HOST)**.

I giocatori reali compaiono come **kart colorati con nametag**, e posizione/direzione si scambiano in tempo reale. Gli avversari controllati dal computer sono ancora presenti nella corsa. Non sono ancora sincronizzati gli oggetti, gli scontri tra i kart umani, le classifiche e i risultati.

## Per giocare da altri dispositivi
- Nella stessa rete Wi-Fi, avvia il server su un PC e apri `http://IP-DEL-PC:3000` dagli altri dispositivi. Potrebbe essere necessario autorizzare il computer nel firewall.
- Su internet, bisogna pubblicare questo server su un hosting Node.js che supporti WebSocket e HTTPS/WSS. Non basta inviare il file HTML a un amico.
- Usa stanze private: il prototipo non include account, moderazione né anticheat; non è consigliato esporlo pubblicamente prima di aggiungerli.

**Nota:** aprire direttamente il file HTML con `file://` non avvia il multiplayer. Occorre aprirlo dall'indirizzo del server.
