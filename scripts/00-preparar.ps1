$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
function Assert-Exit { if ($LASTEXITCODE -ne 0) { throw "Comando fallo ($LASTEXITCODE)" } }
node --version
Assert-Exit
node -e "const [major,minor]=process.versions.node.split('.').map(Number);if(major<22||(major===22&&minor<17))process.exit(1)"
Assert-Exit
npm.cmd ci
Assert-Exit
if (!(Test-Path '.venv/Scripts/python.exe')) {
 if (Get-Command py -ErrorAction SilentlyContinue) { py -3 -m venv .venv } else { python -m venv .venv }
 Assert-Exit
}
.venv/Scripts/python.exe -c "import sys; assert sys.version_info >= (3,10), 'Se requiere Python 3.10 o superior'"
Assert-Exit
.venv/Scripts/python.exe -m pip install -r requirements.txt
Assert-Exit
if (!(Test-Path '.env')) { Copy-Item .env.example .env }
node --env-file=.env workshop/client.mjs wallet
Assert-Exit
Write-Host 'Entorno listo. Edita .env y asigna PARTICIPANT_ID. La clave queda en .local, nunca en Gemini.'
