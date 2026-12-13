#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
dir="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
mkdir -p "$dir"
# Desktop Exec escaping is intentionally restricted to simple paths.
if [[ ! "$root" =~ ^[a-zA-Z0-9_./-]+$ ]]; then echo "Use uma pasta sem espaços ou caracteres especiais." >&2; exit 1; fi
cat > "$dir/axon-voice.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=AXON VOICE
Comment=Estúdio local de criação
Exec=bash "$root/scripts/start-local.sh"
Terminal=true
Categories=AudioVideo;
Icon=audio-x-generic
EOF
echo "Atalho instalado. Abra AXON VOICE no menu e acesse http://127.0.0.1:3000 no navegador."
