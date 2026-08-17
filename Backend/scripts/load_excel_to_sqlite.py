"""Перенос выгрузки из Excel в SQLite (prostor.db).

Использование (из папки Backend, с активированным .venv):
    python scripts/load_excel_to_sqlite.py

Перед запуском при необходимости задайте путь к выгрузке:
    python scripts/load_excel_to_sqlite.py --excel-dir "C:\\путь\\к\\Выгрузке из системы"
"""
import argparse
import glob
import os
import sqlite3

import pandas as pd

DEFAULT_EXCEL_DIR = r"C:\Users\The_Dark_Lord\Downloads\ЛШ_2026\Выгрузка из системы\aaa"
DB_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "prostor.db")


def create_schema(conn: sqlite3.Connection) -> None:
    conn.executescript(
        """
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS companies (
            company_id TEXT PRIMARY KEY,
            name TEXT,
            info TEXT,
            services TEXT,
            rating INTEGER
        );

        CREATE TABLE IF NOT EXISTS contracts (
            contract_id TEXT PRIMARY KEY,
            contract_number TEXT,
            company_id TEXT REFERENCES companies(company_id)
        );

        CREATE TABLE IF NOT EXISTS calc_stages (
            stage_id TEXT PRIMARY KEY,
            calc_id TEXT,
            calc_name TEXT,
            calc_start_date TEXT,
            calc_end_date TEXT,
            contract_id TEXT REFERENCES contracts(contract_id),
            company_id TEXT REFERENCES companies(company_id),
            product_id TEXT,
            product_name TEXT,
            parent_stage_id TEXT,
            stage_name TEXT,
            stage_start_date TEXT,
            stage_end_date TEXT,
            stage_order_num INTEGER,
            stage_documentation_list TEXT
        );

        CREATE TABLE IF NOT EXISTS contract_products (
            contract_id TEXT REFERENCES contracts(contract_id),
            company_id TEXT REFERENCES companies(company_id),
            product_id TEXT,
            product_name TEXT
        );

        CREATE TABLE IF NOT EXISTS product_prices (
            product_id TEXT,
            price_id TEXT,
            product_name TEXT,
            price_name TEXT,
            measurement_name TEXT,
            measurement_type TEXT,
            PRIMARY KEY (product_id, price_id)
        );

        CREATE TABLE IF NOT EXISTS product_operations (
            operation_id TEXT PRIMARY KEY,
            product_id TEXT,
            product_name TEXT,
            operation_name TEXT
        );

        CREATE INDEX IF NOT EXISTS idx_calc_company ON calc_stages(company_id);
        CREATE INDEX IF NOT EXISTS idx_calc_contract ON calc_stages(contract_id);
        CREATE INDEX IF NOT EXISTS idx_calc_product ON calc_stages(product_id);
        CREATE INDEX IF NOT EXISTS idx_contract_company ON contracts(company_id);
        CREATE INDEX IF NOT EXISTS idx_cp_contract ON contract_products(contract_id);
        CREATE INDEX IF NOT EXISTS idx_pp_product ON product_prices(product_id);
        CREATE INDEX IF NOT EXISTS idx_po_product ON product_operations(product_id);
        """
    )


def read_excel(excel_dir: str, filename: str) -> pd.DataFrame:
    return pd.read_excel(os.path.join(excel_dir, filename))


def main() -> None:
    parser = argparse.ArgumentParser(description="Загрузка выгрузки Excel в SQLite")
    parser.add_argument("--excel-dir", default=DEFAULT_EXCEL_DIR, help="Папка с файлами Excel")
    args = parser.parse_args()

    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    create_schema(conn)

    companies = read_excel(args.excel_dir, "0. Компании.xlsx")
    companies = companies.drop_duplicates(subset=["company_id"])
    companies.to_sql("companies", conn, if_exists="replace", index=False)

    contracts = read_excel(args.excel_dir, "1. Договоры.xlsx")
    contracts = contracts.drop_duplicates(subset=["contract_id"])
    contracts.to_sql("contracts", conn, if_exists="replace", index=False)

    calc = read_excel(args.excel_dir, "2. Договор + РС.xlsx")
    calc = calc.drop_duplicates(subset=["stage_id"])
    calc.to_sql("calc_stages", conn, if_exists="replace", index=False)

    cp = read_excel(args.excel_dir, "3. Договор + продукты.xlsx")
    cp = cp.drop_duplicates(subset=["contract_id", "product_id"])
    cp.to_sql("contract_products", conn, if_exists="replace", index=False)

    prices = read_excel(args.excel_dir, "4. Продукты + расценки.xlsx")
    prices = prices.drop_duplicates(subset=["product_id", "price_id"])
    prices.to_sql("product_prices", conn, if_exists="replace", index=False)

    ops = read_excel(args.excel_dir, "5. Продукты + Операции.xlsx")
    ops = ops.drop_duplicates(subset=["operation_id"])
    ops.to_sql("product_operations", conn, if_exists="replace", index=False)

    conn.commit()

    cur = conn.cursor()
    print("\nЗагружено в базу:\n")
    print(f"{'Таблица':24s} {'строк':>6s}")
    print("-" * 34)
    for table in ["companies", "contracts", "calc_stages", "contract_products", "product_prices", "product_operations"]:
        n = cur.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
        print(f"{table:24s} {n:>6d}")

    conn.close()
    print(f"\nБаза сохранена: {DB_PATH}")


if __name__ == "__main__":
    main()
