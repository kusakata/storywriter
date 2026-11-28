#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"
cd "$DIR"
unset ELECTRON_RUN_AS_NODE

if [[ -x "$DIR/Storywriter" ]]; then
  exec "$DIR/Storywriter" --class=Storywriter
fi

ELECTRON="$DIR/node_modules/electron/dist/electron"
if [[ ! -x "$ELECTRON" ]]; then
  msg="Electron not found. Run npm install in the app directory. / Electron が見つかりません。app で npm install してください。"
  if command -v zenity >/dev/null 2>&1; then
    zenity --error --title="Storywriter" --text="$msg"
  elif command -v notify-send >/dev/null 2>&1; then
    notify-send "Storywriter" "$msg"
  else
    echo "$msg" >&2
  fi
  exit 1
fi

exec "$ELECTRON" "$DIR" --class=Storywriter
