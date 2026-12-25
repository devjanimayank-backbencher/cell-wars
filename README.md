# Cell Wars — multiplayer HTML5 arena

A small Agar.io-inspired real-time multiplayer browser game built with HTML5 Canvas, Node.js, Express and Socket.IO.

## Run locally

1. Install Node.js 18 or newer.
2. Open a terminal in this folder.
3. Run `npm install`
4. Run `npm start`
5. Open `http://localhost:3000` in your browser.
6. Open the same URL in another browser/tab or on another device on the same network to test multiplayer.

## Play

- Enter a nickname and click **Play Now**.
- Move your mouse to steer your cell.
- Eat coloured food dots to grow.
- A larger cell can absorb a smaller cell when close enough.
- If absorbed, click **Play Again**.

## Deploy

Deploy this Node.js project to a host that supports persistent WebSocket connections (for example, Render, Railway, or a VPS). Set the start command to `npm start`. Do not deploy this as a static-only site: the Node server is required for multiplayer.

This is a playable starter project, not a production-hardened game. It currently has a simple authoritative server loop and no accounts, anti-cheat, split/eject mechanics, or persistence.
