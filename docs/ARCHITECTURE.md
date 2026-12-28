# PLATWFC architecture

PLATWFC is a browser-based full 3D platform game. The production client uses Three.js/WebGL; there is no 2D fallback renderer.

## Runtime layout

- `index.html` and `style.css` — user interface, HUD, touch controls and Workshop shell.
- `src/game.js` — Three.js scene, player movement, camera, collectibles, interactions and render loop.
- `src/animation.js` — procedural gait poses and run/sprint blending shared by local, bot and remote avatars.
- `src/audio.js` — original procedural audio created through the Web Audio API.
- `src/bots.js` — local AI companion movement and platform traversal.
- `src/multiplayer.js` — browser WebSocket client and remote-player state.
- `server/server.js` — HTTP asset allowlist, health endpoint, Workshop API and WebSocket lifecycle.
- `server/addons.js` — strict validation and normalization for safe JSON Workshop add-ons.
- `server/rooms.js` — room membership and the 16-player room limit.
- `server/network.js` — small transport helpers for JSON messages.
- `shared/protocol.js` — protocol constants shared by the client and server.

## Local development

1. Install Node.js 20 or newer.
2. Run `START-PLATWFC.bat` on Windows, or run `npm install` and `npm start` from `server/`.
3. Open `http://localhost:8080/`.
4. Run `npm test` from `server/` before submitting server changes.

The browser client is also published through GitHub Pages. GitHub Pages is a static host; local Workshop uploads and multiplayer require a running PLATWFC server.

## Design boundaries

- Keep gameplay modules in `src/` and server-only code in `server/`.
- Treat Workshop JSON as untrusted input. Never execute imported code; movement mods may only tune bounded numeric values.
- Keep player names, room IDs and movement values bounded and normalized.
- Preserve the single full 3D runtime. Do not reintroduce legacy/2D game entry points.
- Keep original audio and visual assets separate from third-party game assets.
