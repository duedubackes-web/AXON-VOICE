#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${CODESPACE_NAME:?Run inside Codespaces}"
: "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:?Missing forwarding domain}"
export HOST=0.0.0.0 PORT=3000
export AXON_PUBLIC_ORIGIN="https://${CODESPACE_NAME}-3000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}"
export AXON_PIPER_PYTHON="$PWD/.venv/bin/python"
export AXON_PIPER_MODEL="$PWD/models/pt_BR-faber-medium.onnx"
if [[ -z "${AXON_STUDIO_PASSWORD:-}" ]]; then
 read -rsp "Studio password (16+ characters): " AXON_STUDIO_PASSWORD
 echo
fi
export AXON_STUDIO_PASSWORD
exec node server.js
