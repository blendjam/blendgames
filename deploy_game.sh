#!/usr/bin/env bash
# Host a standalone web game at https://game.blendjam.net/<name>/ on the OCI server.
#   ./deploy_game.sh <build-folder> <name>      e.g.  ./deploy_game.sh ~/exports/piston-puzzle piston-puzzle
#   HOST=ubuntu@1.2.3.4 ./deploy_game.sh ...     (default: the "oci" ssh alias, like deploy_oci.sh)
#
# <build-folder> holds the game's index.html (a Godot web export, or any static web build).
# <name> is the address: lowercase letters, digits and dashes. Deploying the same name again replaces that game.
# The site's old address for it, blendjam.net/games/<name>/, redirects here.
# To send the site's Play button here, set the game's Play URL in the admin to https://game.blendjam.net/<name>/.
#
# scp can't use sudo, so: upload to a temp dir as the ssh user, then swap it into place with sudo over ssh.

set -euo pipefail

HOST="${HOST:-oci}"
SRC="${1:-}"
NAME="${2:-}"
HOSTED_DIR="/var/www/games/hosted"
TMP_DIR="/tmp/game_deploy_${NAME}_$$"
WEB_USER="www-data"

if [ -z "$SRC" ] || [ -z "$NAME" ]; then
  echo "Usage: $0 <build-folder> <name>" >&2
  exit 1
fi
if ! [[ "$NAME" =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]]; then
  echo "Error: name '$NAME' must be lowercase letters, digits and dashes (e.g. piston-puzzle)." >&2
  exit 1
fi
if [ ! -f "$SRC/index.html" ]; then
  echo "Error: '$SRC/index.html' not found: point at the folder the game was exported to." >&2
  exit 1
fi

echo "==> Uploading $SRC to $HOST:$TMP_DIR"
ssh "$HOST" "mkdir -p '$TMP_DIR'"
scp -rq "$SRC"/. "$HOST:$TMP_DIR/"

echo "==> Installing into $HOSTED_DIR/$NAME"
ssh -t "$HOST" "
  set -e
  sudo mkdir -p '$HOSTED_DIR'
  sudo rm -rf '$HOSTED_DIR/.$NAME.new' '$HOSTED_DIR/.$NAME.old'
  sudo cp -a '$TMP_DIR' '$HOSTED_DIR/.$NAME.new'
  sudo chown -R $WEB_USER:$WEB_USER '$HOSTED_DIR/.$NAME.new'
  sudo find '$HOSTED_DIR/.$NAME.new' -type d -exec chmod 755 {} +
  sudo find '$HOSTED_DIR/.$NAME.new' -type f -exec chmod 644 {} +
  # Swap the folders, so players never load half of an upload.
  if [ -d '$HOSTED_DIR/$NAME' ]; then sudo mv '$HOSTED_DIR/$NAME' '$HOSTED_DIR/.$NAME.old'; fi
  sudo mv '$HOSTED_DIR/.$NAME.new' '$HOSTED_DIR/$NAME'
  sudo rm -rf '$HOSTED_DIR/.$NAME.old' '$TMP_DIR'
"

echo "==> Done: https://game.blendjam.net/$NAME/"
