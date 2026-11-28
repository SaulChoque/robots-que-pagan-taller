$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
function Assert-Exit { if ($LASTEXITCODE -ne 0) { throw "Comando fallo ($LASTEXITCODE)" } }
node --env-file-if-exists=.env workshop/client.mjs practice
Assert-Exit
