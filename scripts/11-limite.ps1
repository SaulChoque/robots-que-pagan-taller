$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
node --env-file-if-exists=.env scripts/verify-policy.mjs
if ($LASTEXITCODE -ne 0) { throw 'No se verifico el rechazo por presupuesto' }
