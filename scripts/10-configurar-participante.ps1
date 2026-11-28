param(
 [Parameter(Mandatory=$true)][ValidatePattern('^[a-zA-Z0-9_-]{3,40}$')][string]$ParticipantId,
 [string]$BaseUrl='https://api-dev.tilcai.com/devfest'
)
$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
if (Test-Path '.env') {
 $current=Get-Content .env -Raw
 if ($current -match '(?m)^ADMIN_TOKEN=\S+') { throw 'Esta es la carpeta del operador. Usa otra copia sin .env ni .local para participantes.' }
} else { Copy-Item .env.example .env }
node scripts/configure-participant.mjs $ParticipantId $BaseUrl
if ($LASTEXITCODE -ne 0) { throw 'Configuracion del participante fallida' }
node --env-file=.env workshop/client.mjs wallet
if ($LASTEXITCODE -ne 0) { throw 'No se pudo preparar la wallet' }
Write-Host 'Configura tu clave Gemini en .env y fondea esta wallet con USDC de Sepolia antes de la practica. No compartas .env ni .local.'
