$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
function Assert-Exit { if ($LASTEXITCODE -ne 0) { throw "Comando fallo ($LASTEXITCODE)" } }
Write-Host 'Solo ejecutar al recibir la senal. No repetir pagos ante un timeout.'
.venv/Scripts/adk.exe run workshop/agent
Assert-Exit
