#!/bin/bash
# Opens Terrain Tool Studio in its own window using Chrome, Edge, Brave or Chromium, or in your normal browser otherwise.
cd "$(dirname "$0")" || exit 1
PAGE="$PWD/app/index.html"; URL="file://${PAGE// /%20}"
for B in google-chrome google-chrome-stable microsoft-edge microsoft-edge-stable brave-browser chromium chromium-browser; do
  if command -v "$B" >/dev/null 2>&1; then nohup "$B" "--app=$URL" >/dev/null 2>&1 & exit 0; fi
done
xdg-open "$PAGE" 2>/dev/null || sensible-browser "$PAGE" 2>/dev/null || echo "Open $PAGE in a browser."
