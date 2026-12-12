#!/usr/bin/env python3
"""Build a deduplicated wine import file from the Liv-ex LWIN database (CC BY 4.0).

Usage: build_lwin_import.py LWINdatabase.xlsx existing.json out.jsonl [--limit 5000]
existing.json: list of {brand, name, expression} taken from the live listBottles query.
Every output record copies its names, origin and colour from one LWIN row; nothing is
generated. ABV, grapes and tasting notes are left empty because LWIN does not carry them.
"""
import argparse, collections, json, re, unicodedata, zipfile
import xml.etree.ElementTree as ET

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
ACCENTS = {"Red": "#722F37", "White": "#C9A24B", "Rosé": "#E8A0BF",
           "Sparkling": "#9AA7B2", "Dessert": "#D4A574"}
# Words that do not tell two producers or two wines apart.
PRODUCER_STOP = set("""chateau domaine maison weingut bodegas bodega tenuta quinta azienda agricola
cantina cantine winery wines wine vineyards vineyard cellars cellar estate estates family the and
de du des d da di del della dei la le les el y e domaines chateaux marchesi marques champagne clos mas fattoria
poderi podere vigneti sa srl inc co""".split())
NAME_STOP = set("""the and de du des d da di del la le les wine vin aoc aop doc docg do igt
premier grand cru classe 1er 2eme 3eme 4eme 5eme nv cuvee dry""".split())
# Words that only repeat the wine type, ignored when both sides are that type.
TYPE_WORDS = {"Red": {"red", "rouge", "rosso", "tinto"}, "White": {"white", "blanc", "bianco", "blanco"},
              "Rosé": {"rose", "rosado", "rosato"}, "Dessert": {"port", "porto", "sherry", "madeira"},
              "Sparkling": set(), "Orange": set()}
NOT_A_BOTTLE = re.compile(r"assortment|\bcases?\b|collection pack|mixed lot|\bset\b|gift pack|charity|auction|anniversary|hospices", re.I)


def norm(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\b(19|20)\d\d\b", " ", s)           # vintage years
    s = s.replace("'s", "s").replace("'", " ")
    return re.sub(r"[^a-z0-9]+", " ", s).split()


def producer_tokens(s):
    t = norm(s)
    return frozenset(x for x in t if x not in PRODUCER_STOP) or frozenset(t)


def name_tokens(s, producer):
    return frozenset(x for x in norm(s) if x not in NAME_STOP and x not in producer and x not in PRODUCER_STOP)


def read_xlsx(path):
    z = zipfile.ZipFile(path)
    shared = []
    strings = "xl/sharedStrings.xml" in z.namelist()
    for _, e in ET.iterparse(z.open("xl/sharedStrings.xml")) if strings else ():
        if e.tag == NS + "si":
            shared.append("".join(t.text or "" for t in e.iter(NS + "t")))
            e.clear()
    header = None
    for _, e in ET.iterparse(z.open("xl/worksheets/sheet1.xml")):
        if e.tag != NS + "row":
            continue
        row = {}
        for c in e.findall(NS + "c"):
            col = 0
            for ch in re.match("[A-Z]+", c.get("r")).group():
                col = col * 26 + ord(ch) - 64
            v = c.find(NS + "v")
            if c.get("t") == "inlineStr":
                row[col - 1] = "".join(t.text or "" for t in c.iter(NS + "t"))
            elif c.get("t") == "s":
                row[col - 1] = shared[int(v.text)]
            else:
                row[col - 1] = v.text if v is not None else ""
        e.clear()
        if header is None:
            header = [row[i] for i in sorted(row)]
            continue
        rec = {h: (row.get(i) or "").strip() for i, h in enumerate(header)}
        yield {k: ("" if v == "NA" else v) for k, v in rec.items()}


def wine_type(r):
    if r["TYPE"] == "Fortified Wine":
        return "Dessert"
    if r["SUB_TYPE"] == "Sparkling":
        return "Sparkling"
    if r["SUB_TYPE"] == "Still":
        return {"Red": "Red", "White": "White", "Rose": "Rosé"}.get(r["COLOUR"])
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("xlsx")
    ap.add_argument("existing")
    ap.add_argument("out")
    ap.add_argument("--limit", type=int, default=5000)
    ap.add_argument("--per-producer", type=int, default=6)
    a = ap.parse_args()

    existing = []
    by_token = collections.defaultdict(set)
    for i, b in enumerate(json.load(open(a.existing))):
        p = producer_tokens(b["brand"])
        existing.append((p, name_tokens(b["name"], p), b))
        for t in p:
            by_token[t].add(i)

    def same_producer(p):
        ids = set().union(*(by_token.get(t, set()) for t in p)) if p else set()
        return [existing[i] for i in ids if p <= existing[i][0] or existing[i][0] <= p]

    stats = collections.Counter()
    pool = []
    for r in read_xlsx(a.xlsx):
        stats["rows"] += 1
        if r["STATUS"] != "Live":
            stats["excluded_not_live"] += 1
        elif r["TYPE"] not in ("Wine", "Fortified Wine"):
            stats["excluded_not_wine"] += 1
        elif not (r["PRODUCER_NAME"] and r["DISPLAY_NAME"] and r["COUNTRY"] and re.match(r"\d{7}", r["LWIN"])):
            stats["excluded_missing_producer_country_or_id"] += 1
        elif not wine_type(r):
            stats["excluded_unknown_colour_or_style"] += 1
        elif r["FINAL_VINTAGE"] or r["VINTAGE_CONFIG"] == "singleVintageOnly" or NOT_A_BOTTLE.search(r["DISPLAY_NAME"]):
            stats["excluded_discontinued_one_off_or_pack"] += 1
        else:
            pool.append(r)

    cands, seen = [], set()
    for r in pool:
        brand = " ".join(x for x in (r["PRODUCER_TITLE"], r["PRODUCER_NAME"]) if x)
        p = producer_tokens(r["PRODUCER_NAME"])
        kind = wine_type(r)
        full = name_tokens(r["DISPLAY_NAME"], p)
        geo = frozenset(norm(" ".join((r["COUNTRY"], r["REGION"], r["SUB_REGION"]))))
        wine = name_tokens(r["WINE"], p)
        mine = {full, full - geo} | ({wine} if wine else set())
        if not r["WINE"]:
            mine.add(frozenset())
        near = same_producer(p)
        def dup(name, old_type):
            drop = TYPE_WORDS.get(kind, set()) if old_type == kind else set()
            forms = {m - drop for m in mine}
            return name - drop in forms or name - geo - drop in forms

        if any(dup(n, b["expression"]) for _, n, b in near):
            stats["rejected_duplicate_of_existing"] += 1
            continue
        key = (p, full, kind)
        if key in seen:
            stats["rejected_duplicate_within_lwin"] += 1
            continue
        seen.add(key)
        cands.append((r, brand, p, kind, bool(near)))

    # Selection: producers already in the catalogue first, then the producers with the
    # most LWIN wines (a proxy for how widely traded they are), at most N wines each,
    # plainest (shortest) names first. Countries follow their share of LWIN.
    groups = collections.defaultdict(list)
    for c in cands:
        groups[c[2]].append(c)
    size = {p: len(g) for p, g in groups.items()}
    for g in groups.values():
        g.sort(key=lambda c: (len(c[0]["DISPLAY_NAME"].split()), c[0]["LWIN"]))
    known = sorted((p for p, g in groups.items() if g[0][4]), key=lambda p: (-size[p], sorted(p)))
    picked = [c for p in known for c in groups[p][: a.per_producer]][: a.limit]

    rest = collections.defaultdict(list)
    for p, g in groups.items():
        if not g[0][4]:
            rest[g[0][0]["COUNTRY"]].append(p)
    queues = {}
    for country, ps in rest.items():
        ps.sort(key=lambda p: (-size[p], sorted(p)))
        queues[country] = [c for rank in range(a.per_producer) for p in ps[:400]
                           for c in groups[p][rank:rank + 1]]
    weight = {k: sum(size[p] for p in ps) for k, ps in rest.items()}
    taken = collections.Counter()
    while len(picked) < a.limit and any(len(queues[k]) > taken[k] for k in queues):
        country = min((k for k in queues if len(queues[k]) > taken[k]),
                      key=lambda k: ((taken[k] + 1) / weight[k], k))
        picked.append(queues[country][taken[country]])
        taken[country] += 1

    with open(a.out, "w", encoding="utf-8") as f:
        for r, brand, p, kind, known_producer in picked:
            lwin = r["LWIN"].split(".")[0]
            f.write(json.dumps({
                "id": f"lwin-{lwin}",
                "brand": brand,
                "name": r["DISPLAY_NAME"],
                "expression": kind,
                "grapeRegion": ", ".join(x for x in (r["REGION"], r["COUNTRY"]) if x),
                "aromas": [],
                "flavors": [],
                "accent": ACCENTS[kind],
                "sources": [{"label": f"Liv-ex LWIN {lwin} (CC BY 4.0)", "url": "https://www.liv-ex.com/lwin/"}],
            }, ensure_ascii=False) + "\n")

    stats["eligible_after_dedupe"] = len(cands)
    stats["accepted"] = len(picked)
    stats["accepted_from_producers_already_in_catalog"] = sum(c[4] for c in picked)
    for k, v in stats.items():
        print(f"{k}: {v}")


if __name__ == "__main__":
    main()
