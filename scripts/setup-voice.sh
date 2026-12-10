#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
command -v python3 >/dev/null || { echo "Python 3 necessário"; exit 1; }
command -v ffmpeg >/dev/null || { echo "FFmpeg necessário"; exit 1; }
python3 -m venv .venv
.venv/bin/python -m pip install 'piper-tts==1.3.0'
mkdir -p models
if [[ "${1:-}" != "--accept-model-license" ]]; then
 echo "Revise a licença do modelo: https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_BR/faber/medium"
 echo "Depois execute bash scripts/setup-voice.sh --accept-model-license"
 exit 2
fi
(cd models && ../.venv/bin/python -m piper.download_voices pt_BR-faber-medium)
export AXON_PIPER_PYTHON="$PWD/.venv/bin/python"
export AXON_PIPER_MODEL="$PWD/models/pt_BR-faber-medium.onnx"
node --test local-voice/synthesis.integration.test.js
