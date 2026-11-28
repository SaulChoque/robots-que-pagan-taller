# Robots que pagan — taller DevFest El Alto 2026

Construye un agente con Google ADK y Gemini que consulta una API protegida con x402. Aprenderás a leer un HTTP 402, comprobar red/activo/precio/destino, firmar una autorización y distinguir autorización, liquidación y contenido.

Repositorio: https://github.com/SaulChoque/robots-que-pagan-taller

## 1. Preparación

Instala Git, Node.js 22.17 o superior y Python 3.10 o superior (recomendado 3.13). Necesitas Internet para instalar dependencias. Gemini necesita una clave propia de [Google AI Studio](https://aistudio.google.com/apikey); los ejercicios HTTP directos y el ensayo simulado funcionan sin Gemini.

```sh
git clone https://github.com/SaulChoque/robots-que-pagan-taller.git
cd robots-que-pagan-taller
```

Windows PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\00-preparar.ps1
```

Linux:

```bash
bash scripts/00-preparar.sh
```

El instalador crea `.venv`, instala las versiones fijadas, copia `.env.example` a `.env` si falta y genera una wallet individual en `.local/wallet.key`. Conserva esa carpeta entre ejecuciones. No compartas `.env` ni `.local`; la dirección pública sí se puede compartir. No uses una wallet con dinero real. Ejecuta los comandos desde la carpeta clonada.

Edita `.env` y completa `GOOGLE_API_KEY` si vas a usar Gemini. `GEMINI_MODEL` permite cambiar el modelo por uno habilitado para tu cuenta. Ningún participante necesita las claves privadas del relayer ni un token de administración.

## 2. Escoge el recorrido

### A. Ensayo autónomo y simulado, sin fondos

Terminal 1, en Windows o Linux:

```sh
node scripts/run.mjs server
```

Déjala abierta. Terminal 2, en la misma carpeta:

```sh
node scripts/run.mjs configure equipo-01 http://127.0.0.1:4319
```

Cambia `equipo-01` por tu ID. El modo `mock` verifica firmas localmente, pero **no envía transacciones ni consume USDC**. La respuesta lleva `simulation: true`; no constituye evidencia de un pago en blockchain. Este servidor local no es un relayer de producción y la carrera empieza cerrada.

### B. Taller con el servicio compartido en Sepolia

Solo mientras el organizador mantenga el servicio disponible:

```sh
node scripts/run.mjs configure equipo-01 https://api-dev.tilcai.com/devfest
node scripts/run.mjs wallet
```

Usa un ID único y tu propia wallet. El configurador consulta el 402 y fija Ethereum Sepolia, contrato USDC y destinatario anunciado por ese servicio. Comprueba el origen de la URL con el organizador. No copies el `.env` de otra persona. Lee [cómo obtener fondos de prueba](docs/fondos-sepolia.md) y envía USDC a la dirección que imprime `wallet`.

En Windows también puedes usar `.\scripts\10-configurar-participante.ps1 -ParticipantId equipo-01`; en Linux `bash scripts/10-configurar-participante.sh equipo-01`. Por defecto apuntan al servicio compartido.

## 3. Ejercicios en orden

Los comandos `node scripts/run.mjs ...` son iguales en PowerShell, CMD y Bash.

| Paso | Comando | Qué observar |
| --- | --- | --- |
| Dirección | `node scripts/run.mjs wallet` | Dirección pública; nunca imprime la clave |
| Saldos de Sepolia | `node scripts/run.mjs balance` | ETH y USDC por RPC; lectura sin pago |
| Diagnóstico | `node scripts/run.mjs doctor` | ADK, clave de Gemini y requisitos HTTP; no liquida |
| Inspección | `node scripts/run.mjs inspect` | HTTP 402 y `PAYMENT-REQUIRED`; no firma |
| Límite | `node scripts/run.mjs limit` | Presupuesto cero rechaza antes de firmar |
| Práctica | `node scripts/run.mjs practice` | Política → firma → reintento → contenido/evidencia |
| Agente | `node scripts/run.mjs agent` | ADK llama a la herramienta y Gemini explica su resultado |
| Carrera | `node scripts/run.mjs race` | Solo a la señal del organizador; solicita participar al agente |

Para el agente escribe: **Consulta la pista protegida y explícala.** Para la carrera: **Participa en la carrera y explica el resultado.** El lanzador abre ADK; el pago ocurre cuando se invoca la herramienta.

En el servicio compartido cada práctica/carrera aceptada cuesta **0.001 USDC de prueba** (1000 unidades atómicas). Leer un 402 o verificar el límite no paga. No confundas `MAX_AMOUNT_ATOMIC=10000` (techo por autorización) con el precio, ni con un presupuesto acumulado: ejecutar varias veces puede consumir varias veces. Ante timeout o estado de liquidación incierto, conserva la salida y consulta al organizador antes de repetir.

También hay scripts equivalentes `01-diagnostico`, `03-inspeccionar`, `04-practica`, `05-agente`, `06-concurso`, `11-limite` y `13-saldo`: usa `.ps1` en PowerShell o `bash scripts/NOMBRE.sh` en Linux. CMD puede ejecutar `powershell -ExecutionPolicy Bypass -File scripts\04-practica.ps1` o directamente el lanzador Node.

## 4. Explica lo que ocurrió

Consulta [protocolo y blockchain](docs/protocolo-y-blockchain.md). Entrega una traza donde puedas identificar:

1. Petición inicial sin autorización y respuesta 402.
2. Red `eip155:11155111`, contrato, precio, destinatario y límite local.
3. Autorización firmada, nonce y vigencia. Una firma todavía no es liquidación.
4. Reintento HTTP y verificación/liquidación del servicio.
5. Contenido y resultado. Si es live, revisa el hash en [Sepolia Etherscan](https://sepolia.etherscan.io/); si es mock, identifica explícitamente la simulación.
6. La diferencia entre la ejecución de la herramienta y la explicación del modelo.

## Desarrollo y problemas frecuentes

```sh
npm ci
npm test
```

- Si falta Python o Node, instálalos y vuelve a abrir la terminal. En Linux puedes elegir Python con `PYTHON_BIN=python3.13 bash scripts/00-preparar.sh`.
- Si `doctor` informa que falta Gemini, configura tu clave; inspección, límite y práctica directa no necesitan el modelo.
- Si el faucet rechaza la solicitud, usa el ensayo mock o pide al organizador USDC de prueba. No compres fondos de mainnet para este taller.
- Si aparece `409`, lee el mensaje: la carrera puede estar cerrada, el ID/wallet ya participó o la autorización ya fue usada.
- Si no hay servicio compartido, cambia a localhost y repite el recorrido A.

El repositorio contiene el cliente, agente, servidor simulado y scripts del participante. Las diapositivas y la operación del relayer se mantienen por separado.
