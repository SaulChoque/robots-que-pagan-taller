# USDC y ETH de prueba en Ethereum Sepolia

## Primero, la wallet del taller

Ejecuta la preparación y luego `node scripts/run.mjs wallet`. Copia **esa dirección pública** (empieza con `0x`). Los faucets deben enviar los fondos a la misma wallet que firma el cliente, no a una cuenta distinta de MetaMask. Nunca pegues una clave privada ni frase semilla en un faucet, en el chat o en Gemini.

Red: **Ethereum Sepolia**, chain ID **11155111** (`eip155:11155111`). No selecciones Ethereum mainnet ni Base Sepolia.

## USDC: el activo que paga el acceso

1. Abre https://faucet.circle.com/.
2. Elige USDC y **Ethereum Sepolia**.
3. Pega la dirección pública generada por el taller, completa la verificación que muestre el sitio y solicita tokens.
4. Espera la confirmación y ejecuta `node scripts/run.mjs balance` (Windows: `13-saldo.ps1`; Linux: `bash scripts/13-saldo.sh`).
5. Confirma que el saldo de USDC cubre al menos 0.001 para la práctica y otro 0.001 si vas a participar en la carrera. Repetir prácticas consume más saldo.

Contrato oficial de USDC de prueba en Ethereum Sepolia:

`0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`

USDC usa 6 decimales: 1000 unidades atómicas = 0.001 USDC. Un token con el mismo nombre y otro contrato no sirve. Consulta la [tabla oficial de Circle](https://developers.circle.com/stablecoins/usdc-contract-addresses). Los cupos y requisitos del faucet pueden cambiar: sigue su interfaz; estos tokens no tienen valor monetario.

## ETH: gas para transacciones

Puedes solicitar ETH de Sepolia en el [faucet de Google Cloud](https://cloud.google.com/application/web3/faucet/ethereum/sepolia) o consultar el [faucet de Chainlink](https://faucets.chain.link/sepolia). Selecciona Ethereum Sepolia, usa la misma dirección pública y sigue los requisitos de acceso del proveedor. Algunos faucets requieren iniciar sesión, conectar una wallet o cumplir criterios de elegibilidad; no todos aceptan una wallet recién creada. No compres ETH de mainnet solo para cumplir un requisito del faucet: pide fondos de prueba al organizador o usa mock.

**En este flujo x402 el relayer paga el gas en ETH; el participante autoriza el pago en USDC.** Por tanto, el participante necesita USDC de prueba para usar el servicio compartido, pero no necesita ETH para esa autorización patrocinada. El ETH sí es necesario si después envías tus propias transacciones o despliegas contratos. El organizador mantiene el ETH de la cuenta relayer por separado.

## Verificación y alternativa

`node scripts/run.mjs balance` consulta una RPC pública y comprueba primero que es Ethereum Sepolia. Puedes configurar otra RPC de Sepolia con `SEPOLIA_RPC_URL` en `.env`. Un error de RPC no demuestra que falten fondos: consulta también la dirección en https://sepolia.etherscan.io/.

Si el faucet tarda o impone un límite, continúa con el servidor mock local: no requiere fondos, wallet financiada ni relayer externo. Distingue siempre el resultado simulado de una transacción de Sepolia.
