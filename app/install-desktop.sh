#!/usr/bin/env bash
# Install a FreeDesktop .desktop entry for the current Storywriter location.
# Usage: ./install-desktop.sh [--user|--system] [--uninstall]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"
MODE="user"
UNINSTALL=0

for arg in "$@"; do
  case "$arg" in
    --user) MODE="user" ;;
    --system) MODE="system" ;;
    --uninstall) UNINSTALL=1 ;;
    -h|--help)
      cat <<'EOF'
Install Storywriter into the application menu (Linux).

  ./install-desktop.sh           # ~/.local/share/applications
  ./install-desktop.sh --system  # /usr/local/share/applications (needs root)
  ./install-desktop.sh --uninstall
EOF
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

if [[ "$MODE" == "system" ]]; then
  DEST_DIR="/usr/local/share/applications"
  if [[ "$(id -u)" -ne 0 ]]; then
    echo "System install requires root (e.g. sudo $0 --system)." >&2
    exit 1
  fi
  mkdir -p "$DEST_DIR"
else
  DEST_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
  mkdir -p "$DEST_DIR"
fi

DESKTOP_PATH="$DEST_DIR/storywriter.desktop"

if [[ "$UNINSTALL" -eq 1 ]]; then
  rm -f "$DESKTOP_PATH"
  if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "$DEST_DIR" 2>/dev/null || true
  fi
  echo "Removed $DESKTOP_PATH"
  exit 0
fi

resolve_icon() {
  local candidate
  for candidate in \
    "$SCRIPT_DIR/icon.svg" \
    "$SCRIPT_DIR/icon.png" \
    "$SCRIPT_DIR/resources/icon.svg" \
    "$SCRIPT_DIR/usr/share/icons/hicolor/256x256/apps/storywriter.png"
  do
    if [[ -f "$candidate" ]]; then
      printf '%s' "$candidate"
      return 0
    fi
  done
  printf '%s' "storywriter"
}

if [[ -x "$SCRIPT_DIR/Storywriter" ]]; then
  EXEC_LINE="$SCRIPT_DIR/Storywriter"
  TRY_EXEC="$SCRIPT_DIR/Storywriter"
  PATH_LINE="$SCRIPT_DIR"
elif [[ -x "$SCRIPT_DIR/launch.sh" ]]; then
  EXEC_LINE="$SCRIPT_DIR/launch.sh"
  if [[ -x "$SCRIPT_DIR/node_modules/electron/dist/electron" ]]; then
    TRY_EXEC="$SCRIPT_DIR/node_modules/electron/dist/electron"
  else
    TRY_EXEC="$SCRIPT_DIR/launch.sh"
  fi
  PATH_LINE="$SCRIPT_DIR"
else
  echo "Could not find Storywriter or launch.sh under:" >&2
  echo "  $SCRIPT_DIR" >&2
  echo "Run this script from the app directory or an unpacked release." >&2
  exit 1
fi

ICON="$(resolve_icon)"

cat >"$DESKTOP_PATH" <<EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=Storywriter
GenericName=Novel continuation tool
GenericName[ja]=小説続き執筆ツール
Comment=Continue novels with Ollama / Ollama で小説の続きを書く
Comment[ja]=Ollama で小説の続きとあとがきを書く
Exec=$EXEC_LINE
Path=$PATH_LINE
Icon=$ICON
TryExec=$TRY_EXEC
Terminal=false
StartupNotify=true
StartupWMClass=Storywriter
Categories=Office;TextEditor;
MimeType=text/plain;text/markdown;
Keywords=novel;writing;ollama;小説;
EOF

chmod 644 "$DESKTOP_PATH"
if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$DEST_DIR" 2>/dev/null || true
fi

echo "Installed: $DESKTOP_PATH"
echo "Exec: $EXEC_LINE"
