"""FastAPI-приложение для общения с RAG-агентом ПРОСТОР."""
from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

try:
    from .rag.agent import generate_answer
    from .rag.search import search
except ImportError:
    from rag.agent import generate_answer
    from rag.search import search

app = FastAPI(title="PROSTOR RAG Agent", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    query: str
    top_k: int = 8


class SearchRequest(BaseModel):
    query: str
    top_k: int = 10
    filter_type: Optional[str] = None


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/chat")
def chat(req: ChatRequest):
    """Полный ответ агента: классификация, услуги, исполнители, черновик заявки."""
    answer = generate_answer(req.query, top_k=req.top_k)
    return answer


@app.post("/api/search")
def raw_search(req: SearchRequest):
    """Сырой векторный поиск без LLM (для отладки)."""
    results = search(req.query, top_k=req.top_k, filter_type=req.filter_type)
    return {"results": results}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
