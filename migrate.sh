#!/usr/bin/env bash
# Run ONCE from the repo root, BEFORE copying in the new files.
# Moves the existing game (index.html + audio/images) into public/game/.
set -e
[ -f public/game/index.html ] && { echo "Already migrated."; exit 0; }
mkdir -p public/game
for f in public/*; do [ -d "$f" ] && continue; mv "$f" public/game/; done
echo "Done. Now copy server.js, .devcontainer/ and public/ from the download over your repo, then: npm start"
