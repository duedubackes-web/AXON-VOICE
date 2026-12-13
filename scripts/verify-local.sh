#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -x "$PWD/.venv/bin/python" ]]; then export AXON_PIPER_PYTHON="$PWD/.venv/bin/python"; fi
if [[ -z "${AXON_PIPER_MODEL:-}" && -f "$PWD/models/pt_BR-faber-medium.onnx" ]]; then export AXON_PIPER_MODEL="$PWD/models/pt_BR-faber-medium.onnx"; fi
npm run check
npm test
node local-voice/diagnostics.js
if [[ -z "${AXON_PIPER_MODEL:-}" ]]; then echo "Validação incompleta: configure um modelo Piper licenciado." >&2; exit 2; fi
node --test local-voice/synthesis.integration.test.js
