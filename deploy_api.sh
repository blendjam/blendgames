#!/usr/bin/env bash
# Deploy the catalog API (server/) to the OCI server and (re)start it.
#
#   ./deploy_api.sh            # same ssh alias as deploy_oci.sh
#   HOST=ubuntu@1.2.3.4 ./deploy_api.sh
#
# First run also: creates the "blendjam" system user, installs the systemd
# unit, and writes /etc/blendjam/api.env with a random SESSION_SECRET.
# Set ADMIN_PASSWORD in that file, then run this script again.
# Catalog data lives in /var/lib/blendjam and is never touched by deploys.

set -euo pipefail

HOST="${HOST:-oci}"
APP_DIR="/opt/blendjam-api"
ENV_FILE="/etc/blendjam/api.env"
UNIT="blendjam-api"
TMP_DIR="/tmp/blendjam_api_deploy_$$"

cd "$(dirname "$0")"

echo "==> Uploading server code to $HOST:$TMP_DIR"
ssh "$HOST" "mkdir -p '$TMP_DIR/app/lib'"
scp -q server/index.mjs "$HOST:$TMP_DIR/app/"
scp -q server/lib/*.mjs "$HOST:$TMP_DIR/app/lib/"
# Used only when the server has no catalog yet (first boot).
scp -q public/catalog.json "$HOST:$TMP_DIR/app/seed-catalog.json"
scp -q "deploy/$UNIT.service" "$HOST:$TMP_DIR/"

echo "==> Installing into $APP_DIR"
ssh -t "$HOST" "
  set -e
  if ! command -v node >/dev/null || [ \"\$(node -p 'process.versions.node.split(\".\")[0]')\" -lt 20 ]; then
    echo 'Node 20+ is required on the server (e.g. NodeSource: https://github.com/nodesource/distributions).' >&2
    exit 1
  fi
  id -u blendjam >/dev/null 2>&1 || sudo useradd --system --no-create-home --shell /usr/sbin/nologin blendjam

  sudo mkdir -p '$APP_DIR'
  sudo find '$APP_DIR' -mindepth 1 -delete
  sudo cp -a '$TMP_DIR/app/.' '$APP_DIR/'
  sudo chown -R root:root '$APP_DIR'
  sudo find '$APP_DIR' -type d -exec chmod 755 {} +
  sudo find '$APP_DIR' -type f -exec chmod 644 {} +

  NODE_BIN=\"\$(readlink -f \"\$(command -v node)\")\"
  case \"\$NODE_BIN\" in /home/*|/root/*)
    echo \"Node is installed under a home folder (\$NODE_BIN), which the service is not allowed to read.\" >&2
    echo 'Install Node 20+ system-wide (e.g. NodeSource) and run this again.' >&2
    exit 1;;
  esac
  sed \"s#^ExecStart=/usr/bin/node #ExecStart=\$NODE_BIN #\" '$TMP_DIR/$UNIT.service' | sudo tee /etc/systemd/system/$UNIT.service >/dev/null
  sudo systemctl daemon-reload
  sudo systemctl enable $UNIT >/dev/null 2>&1

  if [ ! -f '$ENV_FILE' ]; then
    sudo mkdir -p \"\$(dirname '$ENV_FILE')\"
    printf 'ADMIN_PASSWORD=\nSESSION_SECRET=%s\n' \"\$(openssl rand -hex 32)\" | sudo tee '$ENV_FILE' >/dev/null
    sudo chmod 600 '$ENV_FILE'
    echo
    echo '!! Created $ENV_FILE. Set ADMIN_PASSWORD (10+ characters) in it:'
    echo '     sudo nano $ENV_FILE'
    echo '   then run ./deploy_api.sh again.'
    rm -rf '$TMP_DIR'
    exit 0
  fi
  rm -rf '$TMP_DIR'

  sudo systemctl restart $UNIT
  for i in 1 2 3 4 5 6 7 8 9 10; do
    if curl -fsS http://127.0.0.1:8787/api/health >/dev/null 2>&1; then echo '==> API is up.'; exit 0; fi
    sleep 1
  done
  echo '!! API did not come up. Logs: sudo journalctl -u $UNIT -n 50' >&2
  exit 1
"

echo "==> Done."
