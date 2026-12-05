#!/bin/bash
# Opens Terrain Tool Studio in its own window using Chrome, Edge, Brave or Chromium, or in your normal browser otherwise.
cd "$(dirname "$0")" || exit 1
PAGE="$PWD/app/index.html"; URL="file://${PAGE// /%20}"
for APP in "Google Chrome" "Microsoft Edge" "Brave Browser" "Chromium"; do
  if [ -d "/Applications/$APP.app" ] || [ -d "$HOME/Applications/$APP.app" ]; then open -na "$APP" --args "--app=$URL"; exit 0; fi
done
open "$PAGE"
