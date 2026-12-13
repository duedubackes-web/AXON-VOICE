#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if ! command -v node >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0])>=22?0:1)'; then
 echo "Instale Node.js 22 ou superior no ambiente de desenvolvimento." >&2
 exit 1
fi
export HOST=127.0.0.1
export PORT=3000
if [[ -x "$PWD/.venv/bin/python" ]]; then export AXON_PIPER_PYTHON="$PWD/.venv/bin/python"; fi
if [[ -z "${AXON_PIPER_MODEL:-}" && -f "$PWD/models/pt_BR-faber-medium.onnx" ]]; then export AXON_PIPER_MODEL="$PWD/models/pt_BR-faber-medium.onnx"; fi
echo "AXON VOICE: http://127.0.0.1:3000"
exec node server.js
