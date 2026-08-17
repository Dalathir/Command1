"""Поиск (retrieval) по векторной БД."""
import chromadb
from typing import List, Dict, Optional

try:
    from .config import CHROMA_DIR, COLLECTION_NAME
    from .indexer import encode_texts, get_collection
except ImportError:
    from config import CHROMA_DIR, COLLECTION_NAME
    from indexer import encode_texts, get_collection


def search(query: str, top_k: int = 10, filter_type: Optional[str] = None) -> List[Dict]:
    """Найти релевантные документы по запросу.

    Args:
        query: текстовый запрос на естественном языке.
        top_k: сколько документов вернуть.
        filter_type: опциональный фильтр по типу ('company', 'product', 'price', 'calc').

    Returns:
        Список словарей с ключами id, text, metadata, distance.
    """
    embedder = encode_texts
    collection = get_collection()
    query_embedding = embedder([query])

    where = {"type": filter_type} if filter_type else None
    result = collection.query(
        query_embeddings=query_embedding,
        n_results=top_k,
        where=where,
        include=["documents", "metadatas", "distances"],
    )

    items = []
    ids = result["ids"][0]
    docs = result["documents"][0]
    metas = result["metadatas"][0]
    dists = result["distances"][0]
    for i, d, m, dist in zip(ids, docs, metas, dists):
        items.append({
            "id": i,
            "text": d,
            "metadata": m,
            "distance": dist,
        })
    return items


if __name__ == "__main__":
    q = "нужна экспертиза технологической документации"
    print(f"Запрос: {q}\n")
    for item in search(q, top_k=5):
        print(f"[{item['metadata']['type']}] {item['text'][:120]}  (dist={item['distance']:.3f})")
        print()
