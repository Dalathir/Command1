"""Индексация документов в Chroma (векторная БД)."""
import os
import chromadb
from sentence_transformers import SentenceTransformer

try:
    from .config import CHROMA_DIR, COLLECTION_NAME, EMBEDDING_MODEL
    from .documents import build_all_docs
except ImportError:
    from config import CHROMA_DIR, COLLECTION_NAME, EMBEDDING_MODEL
    from documents import build_all_docs


_EMBEDDER = None
_COLLECTION = None
_CLIENT = None


def get_embedder():
    global _EMBEDDER
    if _EMBEDDER is None:
        _EMBEDDER = SentenceTransformer(EMBEDDING_MODEL)
    return _EMBEDDER


def get_client():
    global _CLIENT
    if _CLIENT is None:
        _CLIENT = chromadb.PersistentClient(path=CHROMA_DIR)
    return _CLIENT


def get_collection(client: chromadb.ClientAPI = None):
    global _COLLECTION
    if client is None and _COLLECTION is None:
        _COLLECTION = get_client().get_or_create_collection(name=COLLECTION_NAME)
    if client is not None:
        return client.get_or_create_collection(name=COLLECTION_NAME)
    return _COLLECTION


def encode_texts(texts):
    return get_embedder().encode(texts, normalize_embeddings=True).tolist()


def index_all() -> int:
    """Собрать документы, посчитать эмбеддинги и загрузить в Chroma."""
    docs = build_all_docs()
    client = get_client()
    collection = client.get_or_create_collection(name=COLLECTION_NAME)

    ids = [d["id"] for d in docs]
    texts = [d["text"] for d in docs]
    metadatas = [d["metadata"] for d in docs]

    print(f"Индексация {len(docs)} документов...")
    embeddings = encode_texts(texts)

    collection.upsert(
        ids=ids,
        documents=texts,
        embeddings=embeddings,
        metadatas=metadatas,
    )
    return len(docs)


if __name__ == "__main__":
    n = index_all()
    print(f"Готово. Загружено документов: {n}")
