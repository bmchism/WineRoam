#!/usr/bin/env python3
"""Check every catalogue wine against public sources.

Usage: audit.py db.json LWINdatabase.xlsx XWines_wines.csv report.json
db.json: list of plain catalogue records.
Imported (lwin-) wines must equal their source rows field by field. Older wines,
which were written by an AI model, are only checked for existence: "confirmed"
means a source lists the same producer with the same wine name.
"""
import ast, collections, csv, json, sys

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from build_details import named_grapes
from build_lwin_import import TYPE_WORDS, name_tokens, norm, producer_tokens, read_xlsx, wine_type


GENERIC = {"red", "white", "blend", "wine", "estate"}


def main(db, xlsx, xwines, out):
    wines = json.load(open(db, encoding="utf-8"))
    lwin, index, by_token = {}, collections.defaultdict(list), collections.defaultdict(set)

    def add(producer, name, geo, source):
        p = producer_tokens(producer)
        if not p:
            return
        index[p].append((name_tokens(name, p), frozenset(norm(geo)), source))
        for t in p:
            by_token[t].add(p)

    for r in read_xlsx(xlsx):
        if not r["LWIN"]:
            continue
        key = r["LWIN"].split(".")[0]
        lwin["lwin-" + key] = r
        if r["STATUS"] == "Live" and r["TYPE"] in ("Wine", "Fortified Wine") and r["PRODUCER_NAME"]:
            add(r["PRODUCER_NAME"], r["DISPLAY_NAME"],
                " ".join((r["COUNTRY"], r["REGION"], r["SUB_REGION"])), "LWIN " + key)
    xw = {}
    for r in csv.DictReader(open(xwines, encoding="utf-8")):
        xw[r["WineID"]] = r
        add(r["WineryName"], r["WineName"], " ".join((r["Country"], r["RegionName"])), "X-Wines " + r["WineID"])

    problems, checked = [], collections.Counter()
    for w in (w for w in wines if w["id"].startswith("lwin-")):
        checked["imported"] += 1
        r = lwin.get(w["id"])
        bad = []
        if not r or r["STATUS"] != "Live":
            bad.append("not a live LWIN record")
        else:
            brand = " ".join(x for x in (r["PRODUCER_TITLE"], r["PRODUCER_NAME"]) if x)
            want = {"name": r["DISPLAY_NAME"], "brand": brand, "expression": wine_type(r),
                    "grapeRegion": ", ".join(x for x in (r["REGION"], r["COUNTRY"]) if x)}
            bad += [k for k, v in want.items() if w.get(k) != v]
            bad += [k for k in ("aromas", "flavors", "tastingNotes", "story", "aging") if w.get(k)]
            label = w.get("detailSource", "")
            x = xw.get(label.split()[1]) if label.startswith("X-Wines") else None
            if x:
                if w.get("abv") not in (None, float(x["ABV"])):
                    bad.append("abv")
                for field, column in (("grapes", "Grapes"), ("pairings", "Harmonize")):
                    if w.get(field) not in (None, ast.literal_eval(x[column])):
                        bad.append(field)
                bad += [f for f, c in (("body", "Body"), ("acidity", "Acidity")) if w.get(f) not in (None, x[c])]
            else:
                bad += [k for k in ("abv", "body", "acidity", "pairings") if w.get(k) not in (None, [])]
                if w.get("grapes") not in (None, named_grapes(w)):
                    bad.append("grapes")
        if bad:
            problems.append({"id": w["id"], "name": w["name"], "problems": bad})

    joined = collections.defaultdict(list)
    for q in index:
        joined["".join(sorted(q))].append(q)
        for x in q:
            joined[x].append(q)
    older = {}
    for w in (w for w in wines if not w["id"].startswith("lwin-")):
        p = producer_tokens(w["brand"])
        near = [p] if p in index else []
        near += [q for q in set().union(*(by_token.get(t, set()) for t in p)) if q != p and (p <= q or q <= p)]
        # "Molly Dooker" and "Mollydooker" are one producer.
        near += [q for q in joined.get("".join(sorted(norm(w["brand"]))), []) if q not in near]
        rows = [row for q in near for row in index[q]]
        drop = TYPE_WORDS.get(w["expression"], set())
        drop = drop | GENERIC
        mine = name_tokens(w["name"], p) - drop
        hit = None
        for name, geo, source in rows:
            other = name - drop
            if mine == other or (mine - geo == other - geo and (mine - geo or not mine)):
                hit = source
                break
        status = "confirmed" if hit else ("producer_only" if rows else "not_found")
        older[w["id"]] = {"status": status, "source": hit, "brand": w["brand"], "name": w["name"]}
        checked["older_" + status] += 1

    json.dump({"counts": checked, "imported_problems": problems, "older": older},
              open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(dict(checked), "imported problems:", len(problems))
    for p_ in problems[:8]:
        print(p_)


if __name__ == "__main__":
    main(*sys.argv[1:])
