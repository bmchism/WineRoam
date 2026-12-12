#!/usr/bin/env python3
"""Match the loaded LWIN wines to X-Wines (CC0) and write the details we can copy.

Usage: match_xwines.py LWINdatabase.xlsx XWines_Full_100K_wines.csv lwin-wines.jsonl out.jsonl
A wine is matched only when producer, country, type and wine name agree and every
candidate gives the same details; anything doubtful is left without details.
X-Wines: https://github.com/rogerioxavier/X-Wines (de Azambuja, Morais and Filipe, 2023).
"""
import ast, collections, csv, json, sys

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from build_lwin_import import TYPE_WORDS, name_tokens, norm, producer_tokens, read_xlsx

KIND = {"Dessert/Port": "Dessert"}
COUNTRY = {"United States": "United States", "United Kingdom": "United Kingdom"}


def main(xlsx, xwines, imported, out):
    wanted = {r["id"]: r for r in map(json.loads, open(imported, encoding="utf-8"))}
    index = collections.defaultdict(list)
    by_token = collections.defaultdict(set)
    for row in csv.DictReader(open(xwines, encoding="utf-8")):
        p = producer_tokens(row["WineryName"])
        index[p].append(row)
        for t in p:
            by_token[t].add(p)

    stats = collections.Counter()
    with open(out, "w", encoding="utf-8") as f:
        for r in read_xlsx(xlsx):
            wine = wanted.get("lwin-" + r["LWIN"].split(".")[0])
            if not wine:
                continue
            kind = wine["expression"]
            p = producer_tokens(r["PRODUCER_NAME"])
            producers = [p] if p in index else [
                q for q in set().union(*(by_token.get(t, set()) for t in p)) if p <= q or q <= p]
            rows = [x for q in producers for x in index[q]
                    if KIND.get(x["Type"], x["Type"]) == kind and norm(x["Country"]) == norm(r["COUNTRY"])]
            if not rows:
                stats["no_producer_match"] += 1
                continue
            drop = TYPE_WORDS.get(kind, set())
            geo = frozenset(norm(" ".join((r["COUNTRY"], r["REGION"], r["SUB_REGION"]))))
            a = name_tokens(r["DISPLAY_NAME"], p) - drop

            def same(x):
                b = name_tokens(x["WineName"], p) - drop
                if a == b:
                    return True
                if (a - geo) and a - geo == b - geo and b & geo <= a:
                    return True
                return not b and not r["WINE"]

            found = [x for x in rows if same(x)]
            details = {(x["ABV"], x["Grapes"], x["Body"], x["Acidity"], x["Harmonize"]) for x in found}
            if len(details) != 1:
                stats["ambiguous" if details else "no_wine_match"] += 1
                continue
            x = found[0]
            abv = float(x["ABV"] or 0)
            rec = {"id": wine["id"], "abv": abv if 5 <= abv <= 23 else None,
                   "grapes": ast.literal_eval(x["Grapes"] or "[]"), "body": x["Body"] or None,
                   "acidity": x["Acidity"] or None, "pairings": ast.literal_eval(x["Harmonize"] or "[]"),
                   "source": {"label": f"X-Wines {x['WineID']} (CC0)",
                              "url": "https://github.com/rogerioxavier/X-Wines"},
                   "matched": f"{x['WineryName']} / {x['WineName']}"}
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
            stats["matched"] += 1
            stats["matched_with_abv"] += rec["abv"] is not None
    print(dict(stats))


if __name__ == "__main__":
    main(*sys.argv[1:])
