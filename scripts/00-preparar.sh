#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
command -v node >/dev/null || { echo 'Instala Node 22.17+ o 24 LTS.' >&2; exit 1; }
node -e 'const [major,minor]=process.versions.node.split(".").map(Number);if(major<22||(major===22&&minor<17))throw Error("Se requiere Node 22.17+")'
task_python="${PYTHON_BIN:-python3}"
"$task_python" -c 'import sys; assert sys.version_info >= (3,10), "Se requiere Python 3.10+"'
npm ci
if [[ ! -x .venv/bin/python ]]; then "$task_python" -m venv .venv; fi
.venv/bin/python -m pip install -r requirements.txt
if [[ ! -f .env ]]; then cp .env.example .env; chmod 600 .env; fi
node scripts/run.mjs wallet
echo 'Configura tu ID, URL y clave Gemini. La wallet queda en .local; no la compartas.'
