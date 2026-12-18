#!/usr/bin/env bash
# Génère les icônes Android (mipmap-*), les écrans de démarrage et les icônes web
# à partir de assets/icon.png (via scripts/android-icons.py, Python 3 + Pillow).
set -euo pipefail
cd "$(dirname "$0")/.."
exec python3 scripts/android-icons.py
