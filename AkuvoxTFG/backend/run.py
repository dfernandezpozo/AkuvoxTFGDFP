"""
@module run
@description Punto de entrada del backend. Arranca el servidor uvicorn sirviendo
             la app definida en app/main.py.

@usage
    cd backend
    python run.py
    # o, equivalente:
    uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload
"""
import uvicorn

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8001, reload=True)
