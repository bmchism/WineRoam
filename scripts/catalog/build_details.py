#!/usr/bin/env python3
"""Merge X-Wines matches with grapes named in the wine's own LWIN name.

Usage: build_details.py lwin-wines.jsonl xwines-details.jsonl out.jsonl
"""
import json, re, sys, unicodedata

GRAPES = ["Cabernet Sauvignon", "Cabernet Franc", "Sauvignon Blanc", "Chardonnay", "Pinot Noir",
          "Pinot Gris", "Pinot Grigio", "Pinot Blanc", "Merlot", "Syrah", "Shiraz", "Riesling",
          "Zinfandel", "Malbec", "Tempranillo", "Sangiovese", "Nebbiolo", "Grenache",
          "Gewurztraminer", "Chenin Blanc", "Viognier", "Barbera", "Dolcetto", "Gruner Veltliner",
          "Albarino", "Carmenere", "Primitivo", "Vermentino", "Muscat", "Semillon", "Mourvedre",
          "Gamay", "Aligote", "Pinotage", "Verdejo"]


def plain(s):
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()


def named_grapes(wine):
    name = plain(wine["name"]).replace(plain(wine["brand"]), " ")
    return [g for g in GRAPES if re.search(r"\b" + g.lower() + r"\b", name)]


def main(imported, matches, out):
    found = {m["id"]: m for m in map(json.loads, open(matches, encoding="utf-8"))}
    n = from_name = 0
    with open(out, "w", encoding="utf-8") as f:
        for wine in map(json.loads, open(imported, encoding="utf-8")):
            rec = found.get(wine["id"])
            if rec:
                rec.pop("matched", None)
            elif named_grapes(wine):
                rec = {"id": wine["id"], "grapes": named_grapes(wine)}
                from_name += 1
            else:
                continue
            n += 1
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
    print(f"records: {n}, grapes from the wine name only: {from_name}")


if __name__ == "__main__":
    main(*sys.argv[1:])
