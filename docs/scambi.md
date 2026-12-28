# Scambi, doni e poste fra giocatori
Regole in `demo/src/patto.js`, pagina e avvisi in `scambio.js` e `chiedi.js`, la partita a carte con posta è **ancora da collegare**: ci sono le regole, manca `posta.js`. Viaggiano con gli eventi `e` già esistenti (tipo `patto`): il server inoltra e non sa nulla dei beni.

## Il problema
Non c'è un arbitro: ogni telefono ha il suo salvataggio. Se i due togliessero e aggiungessero ognuno per conto suo, un messaggio perso al momento sbagliato raddoppierebbe o cancellerebbe un oggetto. Serve che **uno solo decida** e che l'altro possa sempre chiedere com'è finita.

## Il passaggio in due fasi
A = chi ha invitato (o chi dona), B = l'altro. Ogni accordo ha un codice `q`: un numero a caso scelto da A, le versioni delle due offerte, l'impronta del contenuto. Se un'offerta cambia, cambia `q` e i sì di prima non valgono più.

1. Entrambi confermano lo stesso `q`. Finora nessuno ha toccato niente.
2. B toglie i suoi beni dallo zaino e li scrive nel registro come `pronto`, in un solo salvataggio. Manda `pro`.
3. A controlla di avere ancora i suoi, li toglie, aggiunge quelli di B e scrive `fatto`, in un solo salvataggio. **Questo è il momento in cui lo scambio esiste.** Manda `si`. Se non può o l'accordo non è più vivo, manda `no`.
4. B con `si` prende i beni di A, con `no` riprende i suoi; in entrambi i casi cancella `pronto`. Manda `gra`, e A cancella `fatto`.

Registro e beni stanno nella stessa scrittura di `localStorage`: una ricarica in qualunque punto li trova d'accordo.

| Succede | Effetto |
|---|---|
| Cade la linea o ricarica prima del punto 3 | A ha perso la memoria dell'accordo: risponde `no`, B riprende i suoi |
| Cade dopo il punto 3 | A ha scritto `fatto`: risponde `si` ogni volta che B lo chiede |
| Messaggio ripetuto | Il secondo non trova più la voce e non fa niente |
| Risposta persa | Con qualcuno in stanza, B richiede ogni tre secondi (`chi`) |
| Un terzo nella stanza finge di rispondere | Non conosce il pegno, che A dà solo a B, e viene ignorato |
| Oggetto venduto o indossato intanto | A non lo trova: `no` |
| Zaino pieno, dodici carte della stessa specie | Oggetti e carte aspettano posto, non si perdono |

**Limite.** Se A decide e i due non si incontrano mai più, B non può sapere com'è finita: dopo sette giorni riprende i suoi beni. In quel solo caso i beni di B esistono due volte. Senza un server che faccia da arbitro non si può escludere, e si è scelto di non far perdere niente a nessuno.

## Posta di una partita a carte (regole provate, schermata da fare)
Ognuno mette da parte la sua (`gioco`). Alla fine chi perde lo dice, ma l'oro si muove solo quando chi vince lo chiede e chi perde risponde `si`. Il motore è deterministico: le stesse mosse danno lo stesso vincitore sui due telefoni.
- Chi si arrende, o manca per 60 secondi mentre l'altro è collegato, perde la posta.
- Chi resta può andarsene gratis mentre l'altro manca: ognuno riprende la sua.
- Mancano entrambi: ognuno riprende la sua appena si rivedono, o dopo sette giorni.

## Dati in arrivo
`pulisci` e `genuine` (items.js) accettano solo posti, nomi, rarità, statistiche, gemme e carte del gioco, entro i limiti; il resto annulla l'offerta. Un campo nuovo degli oggetti va aggiunto a `genuine`, altrimenti si perde passando di mano. I testi si scrivono solo con `textContent`. Un gioco modificato può comunque offrire un oggetto che non ha trovato: vale fra amici.

## Prove
`node prova-patti.mjs` (dentro `npm run prova`): 1.500 storie a caso con messaggi persi, ripetuti, fuori ordine e ricariche a metà; alla fine la somma dei beni dei due è quella di partenza. Nel browser vero: scene `scambio`, `rifiuto`, `scade`, `cade`, `falsi`, `dono` di `prova-insieme.mjs`.
