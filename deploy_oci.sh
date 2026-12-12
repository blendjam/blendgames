#!/usr/bin/env bash
# Deploy ./build to /var/www/games/blendgames on the OCI server.
# scp can't use sudo, so: upload to a temp dir as the ssh user,
# then move it into place with sudo over ssh.

set -euo pipefail

HOST="${HOST:-oci}"                          # ssh alias or user@ip
LOCAL_DIR="${1:-./build}"                    # folder to deploy
REMOTE_DIR="/var/www/games/blendgames"       # final location
TMP_DIR="/tmp/blendgames_deploy_$$"          # temp upload location
WEB_USER="www-data"

if [ ! -d "$LOCAL_DIR" ]; then
  echo "Error: '$LOCAL_DIR' not found." >&2
  exit 1
fi

echo "==> Uploading $LOCAL_DIR to $HOST:$TMP_DIR"
ssh "$HOST" "mkdir -p '$TMP_DIR'"
scp -rq "$LOCAL_DIR"/. "$HOST:$TMP_DIR/"

echo "==> Installing into $REMOTE_DIR"
ssh -t "$HOST" "
  set -e
  sudo mkdir -p '$REMOTE_DIR'
  # Replace the whole site. (Standalone games live in /var/www/games/hosted: ./deploy_game.sh.)
  sudo find '$REMOTE_DIR' -mindepth 1 -maxdepth 1 -exec rm -rf {} +
  sudo cp -a '$TMP_DIR'/. '$REMOTE_DIR'/
  sudo chown -R $WEB_USER:$WEB_USER '$REMOTE_DIR'
  sudo find '$REMOTE_DIR' -type d -exec chmod 755 {} +
  sudo find '$REMOTE_DIR' -type f -exec chmod 644 {} +
  rm -rf '$TMP_DIR'
  sudo nginx -t && sudo systemctl reload nginx
"

echo "==> Done. Deployed $LOCAL_DIR to $REMOTE_DIR"