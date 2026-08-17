"""Конфигурация RAG-модуля."""
import os

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BACKEND_DIR, "data")
DB_PATH = os.path.join(DATA_DIR, "prostor.db")
CHROMA_DIR = os.path.join(DATA_DIR, "chroma")

EMBEDDING_MODEL = "cointegrated/rubert-tiny2"
COLLECTION_NAME = "prostor_docs"
