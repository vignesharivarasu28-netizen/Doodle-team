# Doodle Team Online — GitHub Pages edition

This is a static website. It uses PeerJS's public cloud signalling service to connect browsers directly, so you do not need `server.js`, Node.js, Socket.IO, or a separate backend host.

## Publish with GitHub Pages
1. Create a GitHub repository (for example `doodle-team`).
2. Upload `index.html`, `style.css`, and `script.js` to the repository's root folder.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select **main** and **/(root)**, then Save.
6. Wait for GitHub to publish the site. Share the published HTTPS address with friends.

## How to play
- The host selects settings and chooses **Create private room**.
- Share the six-character code with friends.
- Friends open the same GitHub Pages URL, enter their names and the code, then join.
- The host starts the game when everyone has joined.

## Important notes
- This edition uses PeerJS's public signalling infrastructure and direct peer-to-peer browser connections. Internet connectivity and browser/network settings can affect whether peers connect.
- The host's browser coordinates the room and game. The room ends if the host closes the page or loses connection.
- This is a lightweight hobby project, not a hardened public gaming service. Do not use it for private or sensitive information.
