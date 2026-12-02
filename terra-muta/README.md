# Terra Muta: Orde

Gioco single player di sopravvivenza a ondate in 3D, stile cartone, visuale in terza persona.

- **Palazzo**: al centro della base, 5 livelli (Casa di guardia → Cittadella). Sale con i materiali oppure superando ondate; ogni livello allarga il territorio, aggiunge posti per i mercenari e sblocca gradi nuovi.
- **Ondate**: ogni 15 o 20 minuti (scelta a inizio partita). La prima è più debole; ogni 5 arriva un gigante.
- **Mondo**: 3 km per lato caricato a pezzi intorno all'eroe; 2 città grandi e 9 villaggi con case in cui entrare, armadi, casse e auto da saccheggiare (si riempiono di nuovo dopo 3 ondate); 14 avamposti di mostri.
- **Costruzioni a 3 gradi** (semplice, corazzato, élite): staccionata con spuntoni, muro (legno, pietra, acciaio), cancello, trappola, torre arciere, mitragliatrice, lanciafiamme, mortaio, cannone, caserma.
- **Mercenari**: spadaccino → corazzato → soldato romano; arciere → balestriere → soldato con pistola → cecchino, mitragliere o assalto; raccoglitori e cani.
- **Zaino** con armi (pistola, revolver, mitraglietta, pompa, fucile d'assalto, mitragliatrice, fucile di precisione; rarità comune, rara, epica), munizioni, cure e pezzi (chiodi, ingranaggi, polvere, piastre, circuiti).
- **Armeria** nella base, **teletrasporto** alla base, **auto** e **elicottero**.
- **Comandi**: tocco, tastiera e mouse, controller; tutti i tasti si possono cambiare.

## Struttura
- `src/shell.html` interfaccia, `src/js/*.js` codice in ordine (mondo, dati, comandi, audio, gioco, grafica, interfaccia).
- `node build.js` crea `src/game.html` (pagina unica) e `www/` (per l'app Android/iOS con Capacitor).
- `assets/` modelli 3D Quaternius (CC0), vedi `assets/LICENZA.md`.
- La versione precedente con la storia è in `src/js-storia/`, `src/shell-storia.html`, `src/game-storia.html`.
