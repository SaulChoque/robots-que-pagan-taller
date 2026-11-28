#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
if [[ $# -lt 1 || $# -gt 2 ]]; then echo 'Uso: bash scripts/10-configurar-participante.sh equipo-01 [URL]' >&2; exit 1; fi
node scripts/run.mjs configure "$@"
node scripts/run.mjs wallet
