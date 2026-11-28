"""La herramienta ejecuta x402 en Node; Gemini solo ve datos de la respuesta."""
import json, os, subprocess
from pathlib import Path
from dotenv import load_dotenv
from google.adk.agents import Agent
ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")
if not os.getenv("GOOGLE_API_KEY") and os.getenv("GEMINI_API_KEY"):
    os.environ["GOOGLE_API_KEY"] = os.environ.pop("GEMINI_API_KEY")
def consultar_contenido(concurso: bool = False) -> dict:
    """Obtiene la pista protegida por x402. Usa concurso=True solo si el usuario pide participar en la carrera; por defecto es practica."""
    cmd = ["node", "--env-file-if-exists=.env", "workshop/client.mjs", "race" if concurso else "practice"]
    try:
        result = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding='utf-8', timeout=75)
        if result.returncode:
            return {"error": result.stderr.strip(), "success": False}
        return json.loads(result.stdout)
    except (subprocess.TimeoutExpired, json.JSONDecodeError):
        return {"error": "Resultado incierto; revisar traza antes de volver a pagar", "success": False}
root_agent = Agent(
    name="robots_que_pagan",
    model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash"),
    description="Agente del taller DevFest que consulta contenido protegido.",
    instruction="""Responde en español. Para obtener la pista usa consultar_contenido.
Usa concurso=True solo cuando la persona pida participar en la carrera.
Llama a la herramienta una sola vez por petición. Si falla, explica el error y no reintentes un pago.
No inventes contenido, puesto ni pago. Si simulation es true, di que es ensayo simulado sin blockchain.
Explica la pista devuelta y, si existe, el puesto. El premio se valida por el operador.""",
    tools=[consultar_contenido],
)
