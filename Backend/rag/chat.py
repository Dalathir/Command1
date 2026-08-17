"""Интерактивный чат с RAG-агентом в терминале.

Запуск (из Backend):
    .venv\\Scripts\\python.exe -m rag.chat
"""
import json
import sys

try:
    from .agent import generate_answer
except ImportError:
    from agent import generate_answer


def print_answer(ans: dict) -> None:
    if "error" in ans:
        print(f"ОШИБКА: {ans['error']}")
        return
    print("\n" + "=" * 70)
    if ans.get("summary"):
        print(ans["summary"])
    print("\nНамерение:", ans.get("intent", "-"))
    print("=" * 70)

    if ans.get("services"):
        print("\n[Услуги]")
        for s in ans["services"]:
            print(f"  * {s.get('name', '')} — {s.get('reason', '')}")

    if ans.get("executors"):
        print("\n[Исполнители]")
        for e in ans["executors"]:
            print(f"  * {e.get('name', '')} — {e.get('reason', '')}")

    if ans.get("recommendations"):
        print("\n[Рекомендации по заявке]")
        for r in ans["recommendations"]:
            print(f"  - {r}")

    if ans.get("similar_works"):
        print("\n[Аналогичные выполненные работы]")
        for w in ans["similar_works"]:
            print(f"  - {w}")

    if ans.get("related_services"):
        print("\n[Связанные услуги]")
        for s in ans["related_services"]:
            print(f"  - {s}")

    if ans.get("draft"):
        print("\n[Черновик заявки]")
        for k, v in ans["draft"].items():
            print(f"  {k}: {v}")

    print("\n" + "=" * 70)


def main() -> None:
    print("RAG-чат ПРОСТОР (введите 'exit' для выхода)\n")
    while True:
        try:
            query = input("Вы: ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if not query:
            continue
        if query.lower() in ("exit", "quit", "выход"):
            print("Пока!")
            break
        print("Агент думает...")
        ans = generate_answer(query)
        print_answer(ans)


if __name__ == "__main__":
    main()
