# Del agente al protocolo y a blockchain

## ADK y herramientas

El modelo interpreta una intención y puede solicitar una función con argumentos. ADK organiza el agente, sus herramientas y la sesión. En este proyecto `consultar_contenido` ejecuta un cliente Node: el modelo recibe el resultado, nunca la clave de firma. El agente no puede reemplazar la política del cliente con una explicación convincente.

## Intercambio x402

1. El cliente pide un recurso sin prueba de pago.
2. El servidor responde HTTP **402** y describe condiciones en `PAYMENT-REQUIRED`: esquema, red, activo, importe y destinatario.
3. El cliente comprueba esas condiciones contra su política local. Rechaza red, token, destino o precio incorrectos antes de firmar.
4. Firma una autorización EIP-712 para USDC con importe, destino, nonce y vigencia. La firma es permiso para un cobro concreto; todavía no demuestra que ocurrió.
5. Reintenta con `PAYMENT-SIGNATURE`. El servicio solicita al facilitador/relayer verificar y liquidar la autorización.
6. Solo después del resultado aceptado entrega contenido y evidencia del pago (`PAYMENT-RESPONSE` y datos de resultado en este taller).

El relayer envía una transacción y paga el gas. La liquidación y la verificación son estados distintos; un error o timeout requiere conciliar antes de intentar otro pago. Las respuestas mock indican `simulation: true` y no crean transacciones.

## Blockchain, token y gas

Una blockchain mantiene un historial compartido de bloques enlazados mediante hashes y reglas de consenso. Una transacción pasa de enviada a incluida/confirmada; el recibo y el estado del contrato permiten comprobar su resultado. No basta con ver un hash para afirmar que se liquidó con éxito. Ethereum Sepolia es una red de pruebas, distinta de mainnet.

USDC es un token implementado por un contrato en una red concreta. Identifica el activo por **red + dirección de contrato**, no solo por su nombre. ETH es el activo nativo usado para gas. En el taller, el USDC sale del pagador y el ETH de gas del relayer.

El nonce impide reutilizar una autorización ya consumida; la vigencia acota cuándo puede ejecutarse. No equivalen a un límite global de gasto. El cliente de ejemplo aplica un máximo por autorización; no implementa un presupuesto acumulado de sesión.

## Referencias

- [x402: cliente y servidor](https://docs.x402.org/core-concepts/client-server)
- [Facilitador x402](https://docs.x402.org/core-concepts/facilitator)
- [EIP-3009: transferencia con autorización](https://eips.ethereum.org/EIPS/eip-3009)
- [Transacciones Ethereum](https://ethereum.org/en/developers/docs/transactions/)
- [Herramientas ADK](https://google.github.io/adk-docs/tools-custom/)
