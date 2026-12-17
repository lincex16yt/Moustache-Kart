# Moustache Kart GP - Multiplayer reale (versione sperimentale)

Questo aggiornamento fa comunicare **browser di persone diverse** attraverso lo stesso server WebSocket, con stanze private, nomi e kart visibili nel percorso in tempo reale.

## Installazione in GitHub / Render

1. Mantieni il tuo attuale gioco nella cartella principale del repo, chiamato **index.html**. Se avevi già un prototipo online, è meglio usare la versione del gioco prima di quell'esperimento, per evitare due menu online sovrapposti.
2. Carica nella STESSA cartella i tre file dello ZIP: `server.js`, `online-client.js`, `package.json`, sostituendo quelli vecchi quando presenti. **Non caricare solo lo ZIP**.
3. Su Render seleziona **Web Service**, con Build Command `npm install`, Start Command `npm start`. Il progetto viene servito automaticamente su `PORT`.
4. Apri il link `https://...onrender.com` di Render su due browser/dispositivi.
5. Primo dispositivo: CREA stanza. Secondo: ENTRA col codice. Il creatore preme AVVIA ONLINE.
6. Non aprire l'HTML come file locale per l'online.

## Cosa funziona

- Connessione WebSocket reale fra dispositivi diversi tramite il server Node.
- Stanze con codici e fino a 6 partecipanti; host e partenza comune.
- Invio di posizione/direzione ogni ~55 ms, riproduzione dei kart degli amici con targhette colorate e interpolazione.
- Gli avversari artificiali vengono nascosti nella modalità online sperimentale.

## Limiti importanti

- **Beta da collaudare con due browser**. Questo pacchetto aggiorna i file server e client, ma non contiene la tua versione corrente di `index.html` e non è stato possibile provarlo end-to-end sul tuo ultimo gioco.
- Le collisioni tra umani, nitro, oggetti, tempi e classifica ufficiale della gara NON sono ancora sincronizzati/autorevoli.
- Il server riceve le coordinate inviate dai client, quindi non ha anticheat; non esporlo a sconosciuti senza ulteriori controlli.
- Il server mantiene le stanze solo in memoria: al riavvio di Render si perdono.
- Serve il motore del gioco originale con variabili `T`, `sc`, `k`, `AI`, `lap`, `N`, `roadProjection`, `rivalTags` e il pulsante `play`. Se l'index è stato cambiato profondamente, sarà necessario adattare l'integrazione.
