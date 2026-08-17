"""Построение текстовых документов из SQLite для индексации.

Каждая запись превращается в осмысленный русскоязычный текст, по которому
векторный поиск сможет находить релевантные сущности.
"""
import sqlite3
from typing import List, Dict

try:
    from .config import DB_PATH
except ImportError:
    from config import DB_PATH


def _conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def build_company_docs() -> List[Dict]:
    """Документы по компаниям (исполнителям)."""
    docs = []
    conn = _conn()
    rows = conn.execute("SELECT company_id, name, info, services, rating FROM companies").fetchall()
    for r in rows:
        text = (
            f"Компания-исполнитель: {r['name']}. "
            f"Описание: {r['info']} "
            f"Услуги и компетенции: {r['services']} "
            f"Рейтинг: {r['rating']}."
        )
        docs.append({
            "id": f"company:{r['company_id']}",
            "text": text,
            "metadata": {
                "type": "company",
                "company_id": r["company_id"],
                "name": r["name"],
                "rating": r["rating"],
            },
        })
    conn.close()
    return docs


def build_product_docs() -> List[Dict]:
    """Документы по продуктам (услугам) с операциями."""
    docs = []
    conn = _conn()
    rows = conn.execute(
        """
        SELECT p.product_id, p.product_name,
               GROUP_CONCAT(o.operation_name, '; ') AS ops
        FROM (SELECT DISTINCT product_id, product_name FROM product_operations) p
        LEFT JOIN product_operations o ON o.product_id = p.product_id
        GROUP BY p.product_id, p.product_name
        """
    ).fetchall()
    for r in rows:
        ops = r["ops"] or ""
        text = f"Услуга (продукт): {r['product_name']}. Состав работ и операции: {ops}"
        docs.append({
            "id": f"product:{r['product_id']}",
            "text": text,
            "metadata": {
                "type": "product",
                "product_id": r["product_id"],
                "product_name": r["product_name"],
            },
        })
    conn.close()
    return docs


def build_price_docs() -> List[Dict]:
    """Документы по расценкам (роли специалистов и единицы измерения)."""
    docs = []
    conn = _conn()
    rows = conn.execute(
        """
        SELECT price_id, product_id, product_name, price_name, measurement_name, measurement_type
        FROM product_prices
        """
    ).fetchall()
    for r in rows:
        text = (
            f"Услуга: {r['product_name']}. Роль специалиста: {r['price_name']}. "
            f"Единица измерения: {r['measurement_name']} ({r['measurement_type']})."
        )
        docs.append({
            "id": f"price:{r['product_id']}:{r['price_id']}",
            "text": text,
            "metadata": {
                "type": "price",
                "product_id": r["product_id"],
                "product_name": r["product_name"],
                "price_name": r["price_name"],
            },
        })
    conn.close()
    return docs


def build_calc_docs() -> List[Dict]:
    """Документы по расчётам стоимости (заявкам) — аналогам выполненных работ."""
    docs = []
    conn = _conn()
    rows = conn.execute(
        """
        SELECT stage_id, calc_id, calc_name, calc_start_date, calc_end_date,
               product_name, stage_name, stage_documentation_list, company_id
        FROM calc_stages
        """
    ).fetchall()
    for r in rows:
        text = (
            f"Выполненная работа (заявка): {r['calc_name']}. "
            f"Продукт: {r['product_name']}. "
            f"Этап: {r['stage_name']}. "
            f"Результат/документация: {r['stage_documentation_list']}. "
            f"Сроки: {r['calc_start_date']} - {r['calc_end_date']}."
        )
        docs.append({
            "id": f"calc:{r['stage_id']}",
            "text": text,
            "metadata": {
                "type": "calc",
                "calc_id": r["calc_id"],
                "product_name": r["product_name"],
                "company_id": r["company_id"],
                "calc_start_date": r["calc_start_date"],
                "calc_end_date": r["calc_end_date"],
            },
        })
    conn.close()
    return docs


def build_all_docs() -> List[Dict]:
    """Собрать все документы для индексации."""
    docs = []
    docs.extend(build_company_docs())
    docs.extend(build_product_docs())
    docs.extend(build_price_docs())
    docs.extend(build_calc_docs())
    return docs


if __name__ == "__main__":
    all_docs = build_all_docs()
    for d in all_docs[:5]:
        print(d["id"], "->", d["text"][:120])
    print(f"\nВсего документов: {len(all_docs)}")
