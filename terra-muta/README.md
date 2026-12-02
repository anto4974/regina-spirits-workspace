# Terra Muta: Orde

Gioco single player di sopravvivenza a ondate in 3D, stile cartone, visuale in terza persona.

- **Obiettivo**: difendere il falò al centro del fortino da orde di mostri sempre più forti (ogni 5 ondate un gigante).
- **Mondo**: 3 km per lato, generato a pezzi (chunk) che si caricano intorno all'eroe. Distanza di visuale e distanza della telecamera si regolano nelle Opzioni.
- **Costruzione**: muri di legno e pietra, cancelli, trappole, torre balestra, mitragliatrice, cannone, caserma. Si riparano e si migliorano fino al livello 3.
- **Truppe**: raccoglitori, guardie, tiratori, cani, più il compagno (Lisa o Antonio). Ordini: Difendi, Seguimi, Attacca.
- **Avamposti**: 14 campi di mostri con un nido da distruggere per ferro, oro e materiali. Dopo qualche ondata vengono rioccupati più forti.
- **Officina**: potenziamenti per l'eroe, le torri, le truppe, il territorio e il falò.
- **Comandi**: tocco, tastiera e mouse, controller; tutti i tasti si possono cambiare.

## Struttura
- `src/shell.html` interfaccia, `src/js/*.js` codice in ordine (mondo, dati, comandi, audio, gioco, grafica, interfaccia).
- `node build.js` crea `src/game.html` (pagina unica) e `www/` (per l'app Android/iOS con Capacitor).
- `assets/` modelli 3D Quaternius (CC0), vedi `assets/LICENZA.md`.
- La versione precedente con la storia è in `src/js-storia/`, `src/shell-storia.html`, `src/game-storia.html`.
