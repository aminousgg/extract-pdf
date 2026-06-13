#!/usr/bin/env python3
"""Extract bank financial data from PDF and output JSON for the API."""

import json
import sys
import re
from pathlib import Path

import pdfplumber


def clean_cell(value: str) -> str:
    if not value:
        return ""
    value = re.sub(r"(?<=\d)\s+(?=\d)", "", value)
    value = re.sub(r"\s+(?=[,\.])", "", value)
    value = re.sub(r"\(\s+", "(", value)
    value = re.sub(r"\s+\)", ")", value)
    return value.strip()


def parse_number(value: str) -> int | float | str | None:
    s = value.strip() if value else ""
    if not s:
        return None
    negative = False
    if s.startswith("(") and s.endswith(")"):
        negative = True
        s = s[1:-1].strip()
    s = s.replace(",", "")
    if s.startswith("-"):
        negative = True
        s = s[1:].strip()
    if not s:
        return None
    try:
        return -float(s) if negative else (int(s) if "." not in s else float(s))
    except ValueError:
        return value


def _find_row(t, key: str, col=0):
    for row in t:
        if col < len(row) and row[col] is not None:
            cell = str(row[col]).strip().upper()
            if cell == key.upper():
                return row
            m = {
                "CAB. TEGAL": "TEGAL",
                "CAP. KOTA": "KOTA",
                "CAP. MARGADANA": "MARGADANA",
            }
            if cell in m and m[cell] == key.upper():
                return row
    return None


def extract(pdf_path: str) -> list[dict]:
    with pdfplumber.open(pdf_path) as pdf:
        pages = [p.extract_tables() for p in pdf.pages]

    tables = []
    for pt in pages:
        for t in pt:
            cleaned = [[clean_cell(str(cell or "")) for cell in row] for row in t]
            parsed = [[parse_number(cell) for cell in row] for row in cleaned]
            tables.append(parsed)

    result = []
    if len(tables) < 7:
        return result

    t_laba = tables[0]
    t_portofolio = tables[2]
    t_expansion = tables[3]
    t_npl_kol = tables[6]

    cabang_list = ["Tegal", "Kota", "Margadana", "Gabungan"]

    t_ratio = tables[5]

    for cab in cabang_list:
        r1 = _find_row(t_laba, cab)
        r3 = _find_row(t_portofolio, cab)
        r_exp = _find_row(t_expansion, cab)
        r7 = _find_row(t_npl_kol, cab)

        r_ratio = None
        in_ratio_section = False
        for row in t_ratio:
            cell0 = str(row[0]).strip().upper() if row[0] else ""
            if cell0 == "RATIO":
                in_ratio_section = True
                continue
            if in_ratio_section:
                m_cab = _find_row([row], cab)
                if m_cab is not None:
                    r_ratio = row
                    break

        laba = r1[6] if r1 and len(r1) > 6 else None
        laba_mtm = r1[9] if r1 and len(r1) > 9 else None
        dpk_rencana = r3[1] if r3 and len(r3) > 1 else None

        dpk_realisasi = r3[2] if r3 and len(r3) > 2 else None
        dpk_pct = r3[4] if r3 and len(r3) > 4 else None

        ldr = r3[7] if r3 and len(r3) > 7 else None

        ldr_mtm = r3[5] if r3 and len(r3) > 5 else None

        ekspansi_netto = r_exp[8] if r_exp and len(r_exp) > 8 else None

        os_npl = r7[1] if r7 and len(r7) > 1 else None
        kol_2a = r7[2] if r7 and len(r7) > 2 else None
        kol_2b = r7[3] if r7 and len(r7) > 3 else None
        kol_2c = r7[4] if r7 and len(r7) > 4 else None

        npl = r_ratio[2] if r_ratio and len(r_ratio) > 2 else None
        bopo = r_ratio[5] if r_ratio and len(r_ratio) > 5 else None
        roa = r_ratio[8] if r_ratio and len(r_ratio) > 8 else None

        kredit_produktif = None
        kredit_konsumtif = None
        kredit_produktif_mtm = None
        kredit_konsumtif_mtm = None
        kredit_produktif_roff = None
        kredit_konsumtif_roff = None
        kredit_produktif_renc = None
        kredit_konsumtif_renc = None
        kredit_produktif_real = None
        kredit_konsumtif_real = None
        if t_expansion:
            cab_row = _find_row(t_expansion, cab, col=0)
            if cab_row:
                idx = t_expansion.index(cab_row)
                if idx + 1 < len(t_expansion):
                    r_prod = t_expansion[idx + 1]
                    if r_prod and str(r_prod[0]) and "PRODUKTIF" in str(r_prod[0]).upper():
                        kredit_produktif = r_prod[2] if len(r_prod) > 2 else None
                        kredit_produktif_mtm = r_prod[5] if len(r_prod) > 5 else None
                        kredit_produktif_roff = r_prod[9] if len(r_prod) > 9 else None
                        kredit_produktif_renc = r_prod[1] if len(r_prod) > 1 else None
                        kredit_produktif_real = r_prod[2] if len(r_prod) > 2 else None
                    if idx + 2 < len(t_expansion):
                        r_kons = t_expansion[idx + 2]
                        if r_kons and str(r_kons[0]) and "KONSUMTIF" in str(r_kons[0]).upper():
                            kredit_konsumtif = r_kons[2] if len(r_kons) > 2 else None
                            kredit_konsumtif_mtm = r_kons[5] if len(r_kons) > 5 else None
                            kredit_konsumtif_roff = r_kons[9] if len(r_kons) > 9 else None
                            kredit_konsumtif_renc = r_kons[1] if len(r_kons) > 1 else None
                            kredit_konsumtif_real = r_kons[2] if len(r_kons) > 2 else None

        entry = {
            "nama_cabang": cab,
            "laba": laba,
            "laba_mtm_pct": laba_mtm,
            "dpk_rencana": dpk_rencana,
            "dpk_realisasi": dpk_realisasi,
            "dpk_pct": dpk_pct,
            "kredit_produktif_bruto": kredit_produktif,
            "kredit_konsumtif_bruto": kredit_konsumtif,
            "kredit_produktif_mtm_pct": kredit_produktif_mtm,
            "kredit_konsumtif_mtm_pct": kredit_konsumtif_mtm,
            "kredit_produktif_runoff": kredit_produktif_roff,
            "kredit_konsumtif_runoff": kredit_konsumtif_roff,
            "kredit_produktif_rencana": kredit_produktif_renc,
            "kredit_konsumtif_rencana": kredit_konsumtif_renc,
            "kredit_produktif_realisasi": kredit_produktif_real,
            "kredit_konsumtif_realisasi": kredit_konsumtif_real,
            "ekspansi_netto": ekspansi_netto,
            "ldr": ldr,
            "ldr_mtm_pct": ldr_mtm,
            "npl_ratio": npl,
            "roa": roa,
            "bopo": bopo,
            "kol_2a": kol_2a,
            "kol_2b": kol_2b,
            "kol_2c": kol_2c,
        }
        result.append(entry)

    return result


def main():
    if len(sys.argv) < 2:
        print("Usage: extract.py <pdf_path> [--json]", file=sys.stderr)
        sys.exit(1)

    pdf_path = sys.argv[1]
    output_json = "--json" in sys.argv
    data = extract(pdf_path)

    if output_json:
        print(json.dumps(data, indent=2, default=str))
    else:
        for entry in data:
            print(f"{entry['nama_cabang']:12s} laba={entry['laba']}")


if __name__ == "__main__":
    main()
