$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
node scripts/run.mjs balance
if ($LASTEXITCODE -ne 0) { throw 'No se pudo consultar el saldo de Sepolia' }
