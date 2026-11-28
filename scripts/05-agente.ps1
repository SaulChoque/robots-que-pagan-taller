$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
function Assert-Exit { if ($LASTEXITCODE -ne 0) { throw "Comando fallo ($LASTEXITCODE)" } }
if (!(Test-Path '.venv/Scripts/adk.exe')) { throw 'Ejecuta 00-preparar.ps1' }
.venv/Scripts/adk.exe run workshop/agent
Assert-Exit
