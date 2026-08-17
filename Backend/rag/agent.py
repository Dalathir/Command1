"""Слой LLM: обращение к DeepSeek и формирование ответа агента."""
import os
import json
import httpx
from typing import List, Dict

from dotenv import load_dotenv

try:
    from .search import search
except ImportError:
    from search import search

load_dotenv()

DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY")
DEEPSEEK_BASE_URL = os.getenv("DEEPSEEK_BASE_URL", "https://api.deepseek.com")
DEEPSEEK_MODEL = os.getenv("DEEPSEEK_MODEL", "deepseek-chat")


def _build_context(query: str, top_k: int = 8) -> str:
    """Собрать контекст: отдельный поиск по каждому типу сущностей."""
    lines = []
    for t, label, k in [
        ("company", "Компании (исполнители)", 5),
        ("product", "Услуги (продукты)", 5),
        ("calc", "Выполненные работы (заявки)", 8),
        ("price", "Расценки", 3),
    ]:
        results = search(query, top_k=k, filter_type=t)
        if not results:
            continue
        lines.append(f"--- {label} ---")
        for item in results:
            lines.append(f"[{t}] {item['text']}")
    return "\n".join(lines)


def generate_answer(query: str, top_k: int = 8) -> Dict:
    """Сформировать структурированный ответ агента по запросу."""
    context = _build_context(query, top_k=top_k)

    system_prompt = (
        "Ты — интеллектуальный агент платформы ПРОСТОР, вежливый ассистент, который "
        "помогает заказчику сформировать заявку на выполнение работ/услуг. "
        "Отвечай на русском языке, естественно и по-человечески, как опытный консультант. "
        "Используй только предоставленный контекст. Если нужной информации нет — честно скажи.\n\n"
        "Верни ответ строго в формате JSON со следующими полями:\n"
        "{\n"
        "  \"summary\": \"связный ответ пользователю на естественном языке, 2-4 предложения\",\n"
        "  \"intent\": \"короткая классификация намерения запроса\",\n"
        "  \"services\": [{\"name\": \"...\", \"reason\": \"развёрнутое обоснование, почему услуга подходит\"}],\n"
        "  \"executors\": [{\"name\": \"название компании\", \"reason\": \"чем компания подходит, её компетенции\"}],\n"
        "  \"recommendations\": [\"практический совет по заполнению заявки\"],\n"
        "  \"similar_works\": [\"описание аналогичной выполненной работы с деталями\"],\n"
        "  \"related_services\": [\"связанная услуга\"],\n"
        "  \"draft\": {\"service\": \"...\", \"scope\": \"состав работ\", \"deadline\": \"...\"}\n"
        "}\n\n"
        "В поле executors обязательно указывай названия компаний из блока "
        "'Компании (исполнители)'. Пиши обоснования полными предложениями, а не обрывками."
    )

    user_prompt = f"Запрос заказчика: {query}\n\nКонтекст (найденные данные):\n{context}"

    if not DEEPSEEK_API_KEY:
        return {
            "error": "Ключ DEEPSEEK_API_KEY не задан. Заполните его в Backend/.env",
            "context": context,
        }

    url = f"{DEEPSEEK_BASE_URL.rstrip('/')}/chat/completions"
    headers = {
        "Authorization": f"Bearer {DEEPSEEK_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": DEEPSEEK_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": 0.5,
        "response_format": {"type": "json_object"},
    }

    try:
        resp = httpx.post(url, headers=headers, json=payload, timeout=60)
        resp.raise_for_status()
        content = resp.json()["choices"][0]["message"]["content"]
        return json.loads(content)
    except Exception as e:
        return {"error": f"Ошибка вызова LLM: {e}", "context": context}


if __name__ == "__main__":
    import sys
    q = sys.argv[1] if len(sys.argv) > 1 else "нужна экспертиза технологической документации"
    ans = generate_answer(q)
    print(json.dumps(ans, ensure_ascii=False, indent=2))
