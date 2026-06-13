#!/usr/bin/env python3
"""
Extract tables from a PDF and upload to Google Sheets.

Usage:
    python pdf_to_sheets.py <pdf_path> --spreadsheet-id <ID>

Requires key.json (service account) next to this script.
The target Google Sheet must be shared with the service account email as Editor.

Requirements:
    pip install pdfplumber gspread google-auth pandas
"""

import argparse
import re
import sys
import time
from pathlib import Path

import pdfplumber
import gspread
from google.oauth2.service_account import Credentials


SCRIPT_DIR = Path(__file__).resolve().parent
DEFAULT_CREDENTIALS = SCRIPT_DIR / "key.json"

SCOPES = ["https://www.googleapis.com/auth/spreadsheets"]


def clean_cell(value: str) -> str:
    """Clean messy number formatting from PDF extraction (e.g. '1 0,000' -> '10,000')."""
    if not value:
        return ""
    # Remove spaces between digits
    value = re.sub(r"(?<=\d)\s+(?=\d)", "", value)
    # Remove spaces before comma or period
    value = re.sub(r"\s+(?=[,\.])", "", value)
    # Remove spaces after opening paren
    value = re.sub(r"\(\s+", "(", value)
    # Remove spaces before closing paren
    value = re.sub(r"\s+\)", ")", value)
    return value.strip()


def parse_number(value: str) -> int | float | str:
    """Convert a cleaned number string to int/float. Returns the original if not numeric.
    Handles: '20,200,000' -> 20200000, '(3,440,860)' -> -3440860, '82.97' -> 82.97"""
    s = value.strip()
    if not s:
        return s

    negative = False
    if s.startswith("(") and s.endswith(")"):
        negative = True
        s = s[1:-1].strip()

    s = s.replace(",", "")

    if s.startswith("-"):
        negative = True
        s = s[1:].strip()

    if not s:
        return value

    try:
        if "." in s:
            num = float(s)
        else:
            num = int(s)
        return -num if negative else num
    except ValueError:
        return value


def extract_tables(pdf_path: str, no_clean: bool = False) -> list[list[list[str | int | float]]]:
    """Extract all tables from a PDF and convert numbers. Returns a list of tables."""
    tables = []
    with pdfplumber.open(pdf_path) as pdf:
        for i, page in enumerate(pdf.pages):
            page_tables = page.extract_tables()
            if page_tables:
                for j, table in enumerate(page_tables):
                    cleaned = [[(cell or "").strip() for cell in row] for row in table]
                    if not no_clean:
                        cleaned = [[clean_cell(cell) for cell in row] for row in cleaned]
                    parsed = [[parse_number(cell) for cell in row] for row in cleaned]
                    tables.append(parsed)
                    print(f"  Page {i+1}, table {j+1}: {len(parsed)} rows x {len(parsed[0]) if parsed else 0} cols")
            else:
                print(f"  Page {i+1}: no tables found")
    return tables


def _col_letter(n: int) -> str:
    """0-indexed column number to A1 letter (0->A, 25->Z, 26->AA, etc)."""
    s = ""
    while True:
        s = chr(65 + n % 26) + s
        n = n // 26 - 1
        if n < 0:
            break
    return s


def _detect_number_cols(table: list[list]) -> list[bool]:
    """Return a list per column indicating whether it contains numeric data (excluding header row)."""
    if not table or len(table) < 2:
        return [False] * (len(table[0]) if table else 0)
    cols = len(table[0])
    numeric = []
    for c in range(cols):
        numbers = sum(1 for row in table[1:] if c < len(row) and isinstance(row[c], (int, float)))
        numeric.append(numbers > 0)
    return numeric


def upload_to_google_sheets(
    tables: list[list[list]],
    credentials_path: str,
    spreadsheet_id: str,
) -> str:
    """Upload tables to Google Sheets. Each table goes to a separate sheet tab.
    Returns the spreadsheet URL."""
    from gspread.utils import rowcol_to_a1

    creds = Credentials.from_service_account_file(credentials_path, scopes=SCOPES)
    client = gspread.authorize(creds)

    spreadsheet = client.open_by_key(spreadsheet_id)

    for i, table in enumerate(tables):
        tab_name = f"Table_{i+1}" if len(tables) > 1 else "Sheet1"
        try:
            worksheet = spreadsheet.worksheet(tab_name)
        except gspread.WorksheetNotFound:
            worksheet = spreadsheet.add_worksheet(title=tab_name, rows=max(len(table), 100), cols=max(len(table[0]), 10) if table else 10)

        worksheet.update(range_name="A1", values=table)
        print(f"  Uploaded {len(table)} rows to '{tab_name}'")

        # Batch all number-format requests for this table
        num_cols = _detect_number_cols(table)
        if any(num_cols):
            tbl_rows = len(table)
            fmt_reqs = []
            for c, is_num in enumerate(num_cols):
                if is_num:
                    col_l = _col_letter(c)
                    fmt_reqs.append({
                        "range": f"{col_l}2:{col_l}{tbl_rows}",
                        "format": {"numberFormat": {"type": "NUMBER", "pattern": "#,##0.00"}},
                    })
            worksheet.batch_format(fmt_reqs)

        time.sleep(1.5)  # avoid write-rate limits

    return f"https://docs.google.com/spreadsheets/d/{spreadsheet.id}"


def _find_row(t: list, key: str, col: int = 0) -> list | None:
    """Find first row where the given column matches key (case-insensitive)."""
    for row in t:
        if col < len(row) and str(row[col]).strip().upper() == key.upper():
            return row
    return None


def _fmt(val) -> str:
    """Format a number nicely for display, or return string as-is."""
    if isinstance(val, float):
        return f"{val:.2f}"
    if isinstance(val, int):
        return f"{val:,}"
    return str(val)


def build_dashboard(tables: list[list[list]]) -> list[list]:
    """Build a summary dashboard from all extracted tables."""
    d: list[list] = []

    date = tables[0][0][1] if len(tables[0]) > 0 and len(tables[0][0]) > 1 else ""
    d.append([f"DASHBOARD - {date}"])
    d.append([])

    # ── 1. Executive Summary (Gabungan) ──
    d.append(["EXECUTIVE SUMMARY - GABUNGAN"])
    d.append(["Metrik", "RENCANA", "AKTUAL", "LEBIH/(KRG)", "%"])

    t1 = tables[0]
    gab = _find_row(t1, "GABUNGAN")
    if gab:
        d.append(["Laba Sebelum RAK", gab[1], gab[2], gab[3], gab[4]])
        d.append(["Laba Setelah  RAK", gab[1], gab[6], gab[7], gab[8]])

    t3 = tables[2]
    gab3 = _find_row(t3, "GABUNGAN")
    if gab3:
        d.append(["Total Loan Portfolio", gab3[1], gab3[2], gab3[3], gab3[4]])
        d.append(["Rasio LDR", gab3[6], gab3[7], "", gab3[8]])

    t5 = tables[4]
    gab5 = _find_row(t5, "GABUNGAN")
    if gab5:
        d.append(["Total Portfolio (Tabel 5)", gab5[1], gab5[2], gab5[3], gab5[4]])

    t6 = tables[5]
    # Table 6 has two "GABUNGAN" rows — find the one after "RATIO"
    gab6_ratio = None
    found_ratio = False
    for row in t6:
        if str(row[0]).strip().upper() == "RATIO":
            found_ratio = True
            continue
        if found_ratio and str(row[0]).strip().upper() == "GABUNGAN":
            gab6_ratio = row
            break
    if gab6_ratio and len(gab6_ratio) >= 10:
        d.append([])
        d.append(["KEY RATIOS (GABUNGAN)", "RENC.", "REAL.", "%"])
        d.append(["NPL", gab6_ratio[1], gab6_ratio[2], gab6_ratio[3]])
        d.append(["BOPO", gab6_ratio[4], gab6_ratio[5], gab6_ratio[6]])
        d.append(["ROA", gab6_ratio[7], gab6_ratio[8], gab6_ratio[9]])

    d.append([])

    # ── 2. Branch Performance ──
    d.append(["BRANCH PERFORMANCE - LABA"])
    d.append(["Cabang", "RENCANA", "SBLM RAK", "%", "STLH RAK", "%", "mtm %"])
    for row in t1[3:]:
        cab = row[0]
        if cab and str(cab).upper() not in ("", "GABUNGAN"):
            d.append([cab, row[1], row[2], row[4], row[6], row[8], row[9]])
    if gab:
        d.append(["GABUNGAN", gab[1], gab[2], gab[4], gab[6], gab[8], gab[9]])

    d.append([])

    # ── 3. Loan Portfolio by Branch ──
    d.append(["LOAN PORTFOLIO BY BRANCH"])
    d.append(["Cabang", "RENCANA", "REALISASI", "%", "mtm %", "LDR REAL", "LDR %"])
    for row in t3[2:]:
        cab = row[0]
        if cab and str(cab).upper() not in ("", "GABUNGAN"):
            d.append([cab, row[1], row[2], row[4], row[5], row[7], row[8]])
    if gab3:
        d.append(["GABUNGAN", gab3[1], gab3[2], gab3[4], gab3[5], gab3[7], gab3[8]])

    d.append([])

    # ── 4. Key Ratios by Branch ──
    d.append(["KEY RATIOS BY BRANCH"])
    d.append(["Cabang", "NPL RENC", "NPL REAL", "%", "BOPO RENC", "BOPO REAL", "%", "ROA RENC", "ROA REAL", "%"])
    in_ratio = False
    for row in t6:
        if str(row[0]).strip().upper() == "RATIO":
            in_ratio = True
            continue
        if in_ratio and row[0] and str(row[0]).strip() not in ("", "RENC.", "REAL.", "%"):
            d.append([row[0], row[1], row[2], row[3], row[4], row[5], row[6], row[7], row[8], row[9]])

    d.append([])

    # ── 5. NPL & Collectibility ──
    t7 = tables[6]
    d.append(["NPL & KOLEKTIBILITAS"])
    d.append(["Cabang", "OS NPL", "2A", "2B", "2C"])
    for row in t7[2:]:
        if row[0]:
            d.append([row[0], row[1], row[2], row[3], row[4]])

    d.append([])

    # ── 6. Credit Expansion (Gabungan) ──
    t4 = tables[3]
    gab4 = _find_row(t4, "GABUNGAN")
    d.append(["KREDIT EXPANSION (GABUNGAN)"])
    d.append(["RENCANA", "REALISASI", "%", "Bruto", "Revolving", "Netto", "mtm %"])
    if gab4:
        d.append([gab4[1], gab4[2], gab4[4], gab4[6], gab4[7], gab4[8], gab4[5]])

    return d


def _upload_dashboard(spreadsheet, dashboard: list[list]):
    """Upload dashboard and apply formatting (batched to avoid rate limits)."""
    try:
        ws = spreadsheet.worksheet("Dashboard")
        ws.clear()
    except gspread.WorksheetNotFound:
        ws = spreadsheet.add_worksheet("Dashboard", rows=max(len(dashboard), 50), cols=20)

    ws.update(range_name="A1", values=dashboard)
    rows = len(dashboard)
    cols = max(len(r) for r in dashboard) if dashboard else 1

    # Collect all format requests into a single batch
    requests = []
    last_col_letter = _col_letter(cols - 1) if cols > 1 else "A"

    for i, row in enumerate(dashboard, start=1):
        if not row:
            continue
        first = str(row[0])
        is_header = False
        if first and first == first.upper() and first != first.title() and len(first) > 3:
            is_header = True
        if i > 1 and not dashboard[i - 2]:
            is_header = True
        if is_header:
            requests.append({
                "range": f"A{i}:{last_col_letter}{i}",
                "format": {"textFormat": {"bold": True}},
            })

    if cols > 1 and requests:
        requests.append({
            "range": f"B2:{last_col_letter}{rows}",
            "format": {"numberFormat": {"type": "NUMBER", "pattern": "#,##0.00"}},
        })
        ws.batch_format(requests)

    print(f"  Dashboard created with {rows} rows")


def main():
    parser = argparse.ArgumentParser(description="Extract PDF tables to Google Sheets")
    parser.add_argument("pdf", help="Path to the PDF file")
    parser.add_argument("--credentials", "-c", default=str(DEFAULT_CREDENTIALS), help="Path to Google service account JSON key (default: key.json next to script)")
    parser.add_argument("--spreadsheet-id", "-id", required=True, help="Google Sheet ID (share sheet with service account email as Editor first)")
    parser.add_argument("--no-clean", action="store_true", help="Skip number formatting cleanup")
    args = parser.parse_args()

    pdf_path = Path(args.pdf)
    if not pdf_path.exists():
        print(f"Error: file not found: {pdf_path}", file=sys.stderr)
        sys.exit(1)

    print(f"Extracting tables from: {pdf_path}")
    tables = extract_tables(str(pdf_path), no_clean=args.no_clean)

    if not tables:
        print("No tables found in PDF.")
        sys.exit(0)

    print(f"\nUploading {len(tables)} table(s) to Google Sheets...")
    url = upload_to_google_sheets(tables, args.credentials, args.spreadsheet_id)

    print("  Building dashboard...")
    creds = Credentials.from_service_account_file(args.credentials, scopes=SCOPES)
    client = gspread.authorize(creds)
    spreadsheet = client.open_by_key(args.spreadsheet_id)
    dashboard = build_dashboard(tables)
    _upload_dashboard(spreadsheet, dashboard)

    print(f"\nDone! Spreadsheet available at:\n{url}")


if __name__ == "__main__":
    main()
