# Torbaria

An isometric pixel-art action RPG that runs in the browser, made for phones first. Five classes, an open world with a village, dungeons and bosses, a skill web, monster cards with their own card game, and rooms to play together.

**[Play the demo](https://livingsparks10.github.io/torbaria/play/)** in your browser (one player, saved on your device) or see the [presentation](https://livingsparks10.github.io/torbaria/).

![The Gravedigger and the enemies they raised fighting in Ember Quarry](docs/media/fight.webp)

| The Pale Listener, one of five bosses | One village, five looks |
|---|---|
| ![A Barbarian fighting the Pale Listener](docs/media/boss.webp) | ![The same village square in five different looks](docs/media/looks.webp) |

Built with [Three.js](https://threejs.org). The whole game is bundled into one HTML file; the multiplayer server uses [Colyseus](https://colyseus.io). Game text is in English, code comments and docs are in Italian.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```
cd demo
npm install
npm run build
npm run serve
```

Then open http://127.0.0.1:8420.

`npm run demo` builds the one-player version, plain files with no server, into `demo/solo/`.

## Controls

- **Phone:** joystick on the left, actions on the right. Add the page to your home screen to play full screen.
- **Keyboard:** WASD or arrows to move, Space or J to attack, 1 2 3 (or K, L, Shift) for skills, I for the bag, M for the map, P or Esc to pause.

## Play together

The server listens on your computer only. To let friends in, put a [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) in front of it, create `demo/locale.json` and run `npm run online`:

```json
{ "tunnel": "/path/to/your/tunnel.yml" }
```

Before you put it online:

- Rate limits trust the `cf-connecting-ip` header. Behind any other proxy, change `indirizzo()` in `demo/server/limiti.js`, or visitors can get around them.
- Saves are protected by a 4-digit PIN with a limit on attempts. That is enough for a game among friends, not for anything sensitive.
- Saves are plain JSON files in `demo/salvataggi/`, which git ignores. Do not commit them.

## Tests

- `npm run prova`: rules and a smoke test in Chrome. Set `CHROME` if it is not found.
- `npm run prova:server`: saves and rooms. The browser part needs `playwright-core`.
- `npm run prova:insieme`: several browsers in one room. Needs `playwright-core`.

## Layout

- `demo/src/`: the game
- `demo/server/`: saves and rooms
- `modelli/`: Blender scripts that generate `demo/public/modelli.bin`
- `docs/`: notes on skills, levelling, difficulty and trading, and `index.html`, the presentation page

## License

The source is available under the [PolyForm Noncommercial License 1.0.0](LICENSE): use it, change it and share it for noncommercial purposes. **Want to sell it or use it commercially? Open an issue to ask for a commercial license.**
