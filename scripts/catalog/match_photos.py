#!/usr/bin/env python3
"""Match catalogue wines to Open Food Facts front-label photos (CC BY-SA 3.0).

Usage: match_photos.py db.json off.jsonl out.jsonl
Strict on purpose: the producer must appear in the product's brand or name, and
the words that identify the wine must be the same on both sides.
"""
import collections, json, re, sys

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from build_lwin_import import NAME_STOP, PRODUCER_STOP, norm, producer_tokens

# Words on a shop listing that say nothing about which wine it is.
NOISE = NAME_STOP | PRODUCER_STOP | set("""vino vin rouge red rosso tinto white blanc bianco blanco wine
75cl 750ml cl ml 75 750 bouteille bottle appellation origine protegee controlee denominazione origine
denominacion dop igp aop vdp grande reserve""".split()) - {"reserve", "grande"}


def words(text):
    return {t for t in norm(text) if t not in NOISE and not re.fullmatch(r"\d+(cl|ml|l)?|(19|20)\d\d", t)}


def main(db, off, out):
    products, by_token = [], collections.defaultdict(set)
    for p in map(json.loads, open(off, encoding="utf-8")):
        name, brands = p.get("product_name") or "", p.get("brands") or ""
        url = p.get("image_front_url") or ""
        if not name or not url.startswith("https://images.openfoodfacts.org/"):
            continue
        every = words(name + " " + brands)
        for t in every:
            by_token[t].add(len(products))
        products.append((every, words(name), name, brands, url))

    stats = collections.Counter()
    with open(out, "w", encoding="utf-8") as f:
        for w in json.load(open(db, encoding="utf-8")):
            producer = producer_tokens(w["brand"]) - {"wine"}
            if not producer:
                continue
            region = set(norm(w.get("grapeRegion") or ""))
            core = words(w["name"]) - producer
            candidates = set.intersection(*(by_token.get(t, set()) for t in producer))
            found = []
            for i in candidates:
                every, named, pname, brands, url = products[i]
                other = named - producer
                # Region words may be missing on either side; anything else must agree,
                # and at least one identifying word must be shared unless both are bare.
                if (core - region) == (other - region) and (core - region or core == other):
                    found.append((pname, brands, url))
            if found:
                pname, brands, url = sorted(found, key=lambda x: x[2])[0]
                f.write(json.dumps({"id": w["id"], "name": w["name"], "expression": w["expression"],
                                    "url": url, "product": pname, "brands": brands}, ensure_ascii=False) + "\n")
                stats["matched"] += 1
                stats["matched_imported" if w["id"].startswith("lwin-") else "matched_older"] += 1
    print(dict(stats), "products:", len(products))


if __name__ == "__main__":
    main(*sys.argv[1:])
