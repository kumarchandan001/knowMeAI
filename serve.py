from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from backend.main import chat

app = FastAPI()

app.add_api_route("/api/chat", chat, methods=["POST"])
app.add_api_route("/chat", chat, methods=["POST"])

# Register the chat routes before mounting the website at the root.
frontend_dir = Path(__file__).resolve().parent / "frontend" / "dist"
app.mount("/", StaticFiles(directory=frontend_dir, html=True), name="frontend")
