import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppBar from "../components/AppBar";
import { countryOf, flag, typeColor } from "../lib/wineStyle";
import "../design/wine.css";
import BottleVisual from "../components/BottleVisual";
import CatalogCard from "../design/ui/CatalogCard";
import { SkeletonList } from "../components/Skeleton";
import Disclaimer from "../components/Disclaimer";
import { listBottles, bottlePopularity } from "../lib/api";
import { syncFavorites } from "../lib/favorites";
import { useAuth } from "../lib/auth";
import { EXPRESSIONS, type Bottle, type Expression } from "../types";

const filters: ("All" | Expression)[] = ["All", ...EXPRESSIONS];

type Sort = "az" | "za" | "abv-desc" | "abv-asc" | "expr" | "pop";
const SORTS: { v: Sort; label: string }[] = [
  { v: "pop", label: "Most popular" },
  { v: "az", label: "Name A–Z" },
  { v: "za", label: "Name Z–A" },
  { v: "abv-desc", label: "ABV high → low" },
  { v: "abv-asc", label: "ABV low → high" },
  { v: "expr", label: "By wine type" },
];

const PAGE = 48;

const exprIndex = (e: Expression) => EXPRESSIONS.indexOf(e);

export default function Catalog() {
  const [active, setActive] = useState<(typeof filters)[number]>("All");
  const [all, setAll] = useState<Bottle[]>([]);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("pop");
  const [afOnly, setAfOnly] = useState(false);
  const [favOnly, setFavOnly] = useState(false);
  const [country, setCountry] = useState("All");
  const [region, setRegion] = useState("All");
  const [favs, setFavs] = useState<Set<string>>(new Set());
  const [pop, setPop] = useState<Map<string, number>>(new Map());
  const { user } = useAuth();

  // Live favorite counts → popularity ranking (refreshes each visit).
  useEffect(() => {
    bottlePopularity().then(setPop).catch(() => {});
  }, []);

  useEffect(() => {
    let on = true;
    listBottles().then(({ bottles, live }) => {
      if (!on) return;
      setAll(bottles);
      setLive(live);
      setLoading(false);
    });
    return () => {
      on = false;
    };
  }, []);

  useEffect(() => {
    syncFavorites(!!user).then((ids) => setFavs(new Set(ids))).catch(() => {});
  }, [user]);

  // Derive country and region options from the loaded data
  const { countries, regions } = useMemo(() => {
    const countryMap: Record<string, number> = {};
    const regionMap: Record<string, number> = {};
    for (const b of all) {
      const r = b.grapeRegion || b.agaveRegion || "";
      if (!r) continue;
      const parts = r.split(",").map((s) => s.trim());
      if (parts.length >= 2) {
        const c = parts[parts.length - 1];
        countryMap[c] = (countryMap[c] || 0) + 1;
        // Use the first part as the sub-region
        const subRegion = parts[0];
        regionMap[subRegion] = (regionMap[subRegion] || 0) + 1;
      } else if (r) {
        regionMap[r] = (regionMap[r] || 0) + 1;
      }
    }
    return {
      countries: Object.entries(countryMap).sort((a, b) => b[1] - a[1]).map(([k]) => k),
      regions: Object.entries(regionMap).sort((a, b) => b[1] - a[1]).map(([k]) => k),
    };
  }, [all]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let out = all.filter((b) => {
      const wineType = b.wineType || b.expression || "";
      if (active !== "All" && wineType !== active) return false;
      if (afOnly && !b.organic && !b.additiveFree) return false;
      if (favOnly && !favs.has(b.id)) return false;
      const r = b.grapeRegion || b.agaveRegion || "";
      if (country !== "All" && !r.toLowerCase().includes(country.toLowerCase())) return false;
      if (region !== "All" && !r.toLowerCase().includes(region.toLowerCase())) return false;
      if (needle && !`${b.name} ${b.brand || ""} ${b.nom || ""} ${r}`.toLowerCase().includes(needle)) return false;
      return true;
    });
    out = [...out].sort((a, b) => {
      switch (sort) {
        case "za": return b.name.localeCompare(a.name);
        case "abv-desc": return (b.abv || 0) - (a.abv || 0) || a.name.localeCompare(b.name);
        case "abv-asc": return (a.abv || 0) - (b.abv || 0) || a.name.localeCompare(b.name);
        case "expr": return exprIndex(a.wineType || a.expression || "Red") - exprIndex(b.wineType || b.expression || "Red") || a.name.localeCompare(b.name);
        case "pop": return (pop.get(b.id) ?? 0) - (pop.get(a.id) ?? 0) || a.name.localeCompare(b.name);
        default: return a.name.localeCompare(b.name);
      }
    });
    return out;
  }, [all, active, q, sort, afOnly, favOnly, country, region, favs, pop]);

  const navigate = useNavigate();
  const topCountries = useMemo(() => {
    const n: Record<string, number> = {};
    for (const b of all) {
      const c = countryOf(b.grapeRegion || "");
      if (c) n[c] = (n[c] || 0) + 1;
    }
    return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 10);
  }, [all]);
  const tileColors = ["Red", "Sparkling", "Rosé", "Dessert", "Other", "White"];
  const surprise = () => {
    if (list.length) navigate(`/bottle/${list[Math.floor(Math.random() * list.length)].id}`);
  };

  const afCount = useMemo(() => all.filter((b) => b.organic || b.additiveFree).length, [all]);

  const pageKey = `${active}|${sort}|${afOnly}|${favOnly}|${country}|${region}|${q}`;
  const [page, setPage] = useState({ key: "", n: PAGE });
  const shown = page.key === pageKey ? page.n : PAGE;

  return (
    <>
      <AppBar />
      <main className="screen cat-screen">
        <section className="rl-hero cat-hero">
          <div className="rl-in">
            <span className="rl-pill">{all.length || "Loading"} bottles{live ? ", live" : ""}</span>
            <h1>Explore <em>Wines</em></h1>
            <p className="rl-sub">The 🍇 badge marks organic and biodynamic bottles.</p>
            <div className="cat-search">
              <input
                className="field"
                type="search"
                aria-label="Search wines"
                placeholder="Search producer, region, grape…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          </div>
        </section>

        <div className="cat-wrap">
        <div className="chips">
          {filters.map((f) => (
            <button
              key={f}
              className={`chip tap type${active === f ? " active" : ""}`}
              style={{ "--c": typeColor(f) } as CSSProperties}
              onClick={() => setActive(f)}
            >
              {f}
            </button>
          ))}
        </div>

        {topCountries.length > 0 && (
          <>
            <h2 className="shelf-title">Travel by the glass</h2>
            <div className="countries">
              {topCountries.map(([c, n], i) => (
                <button
                  key={c}
                  className={`country${country === c ? " active" : ""}`}
                  style={{ "--c": typeColor(tileColors[i % tileColors.length]) } as CSSProperties}
                  aria-pressed={country === c}
                  onClick={() => setCountry(country === c ? "All" : c)}
                >
                  <span className="f" aria-hidden>{flag(c)}</span>
                  <b>{c}</b>
                  <small>{n.toLocaleString()} wines</small>
                </button>
              ))}
            </div>
          </>
        )}

        <div className="catalog-controls">
          <select className="select-mini" aria-label="Sort wines" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            {SORTS.map((s) => (
              <option key={s.v} value={s.v}>{s.label}</option>
            ))}
          </select>
          {countries.length > 0 && (
            <select className="select-mini" aria-label="Filter by country" value={country} onChange={(e) => setCountry(e.target.value)}>
              <option value="All">All Countries</option>
              {countries.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          {regions.length > 0 && (
            <select className="select-mini" aria-label="Filter by region" value={region} onChange={(e) => setRegion(e.target.value)}>
              <option value="All">All Regions</option>
              {regions.slice(0, 30).map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          )}
        </div>
        <div className="catalog-controls" style={{ marginTop: 6 }}>
          <button className={`chip tap${afOnly ? " active" : ""}`} onClick={() => setAfOnly((v) => !v)}>
            🍇 Organic{afCount ? ` · ${afCount}` : ""}
          </button>
          <button className={`chip tap${favOnly ? " active" : ""}`} onClick={() => setFavOnly((v) => !v)}>
            ★ Favorites
          </button>
          {(country !== "All" || region !== "All" || afOnly || favOnly || active !== "All") && (
            <button className="chip tap" onClick={() => { setActive("All"); setCountry("All"); setRegion("All"); setAfOnly(false); setFavOnly(false); setQ(""); }}>
              ✕ Clear all
            </button>
          )}
        </div>

        {!loading && list.length > 1 && (
          <button className="surprise tap" onClick={surprise}>🎲 Surprise me with a bottle</button>
        )}
        <p className="cat-count" role="status">{loading ? "Loading bottles" : `${list.length} ${list.length === 1 ? "bottle" : "bottles"}`}</p>

        {loading ? (
          <SkeletonList rows={6} />
        ) : list.length === 0 ? (
          <div className="card cat-empty">
            <p className="muted">No bottles match those filters.</p>
            <button className="btn secondary" onClick={() => { setActive("All"); setQ(""); setAfOnly(false); setFavOnly(false); setCountry("All"); setRegion("All"); }}>
              Clear filters
            </button>
          </div>
        ) : (
          <div className="cat-grid">
            {list.slice(0, shown).map((b) => {
        const imageUrl = b.imageKeys?.[0];
        const accent = b.accent || "var(--primary)";
        const color = typeColor(b.wineType || b.expression);
        const wineType = b.wineType || b.expression || "Red";
        const producer = b.producer || b.brand || "";
        const region = b.region || b.grapeRegion || b.agaveRegion || "";
        const flavors = b.flavors ?? [];
        const tags = flavors.length ? flavors : (b.grapes ?? []);
              return (
                <CatalogCard
                  key={b.id}
                  to={`/bottle/${b.id}`}
                  accent={color}
                  art={imageUrl ? <img src={imageUrl} alt="" loading="lazy" /> : <BottleVisual name={producer} accent={accent} type={wineType} />}
                  style={wineType}
                  name={b.name}
                  meta={region ? `${flag(countryOf(region))} ${producer} · ${region}` : producer}
                  badge={b.organic ? { icon: "🍇", label: "Organic/Biodynamic" } : undefined}
                  tags={tags}
                />
              );
            })}
          </div>
        )}
        {!loading && list.length > shown && (
          <div className="cat-more">
            <button className="btn" onClick={() => setPage({ key: pageKey, n: shown + PAGE })}>
              Show more bottles
            </button>
          </div>
        )}
        {all.some((b) => b.id.startsWith("lwin-")) && (
          <p className="muted" style={{ fontSize: 12 }}>
            Some wine listings are adapted from the <a href="https://www.liv-ex.com/lwin/">Liv-ex LWIN database</a>,
            licensed under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. We filtered the list
            and reformatted region and type.
          </p>
        )}
        {all.some((b) => b.imageKeys?.[0]?.includes("images.openfoodfacts.org")) && (
          <p className="muted" style={{ fontSize: 12 }}>
            Bottle photos by <a href="https://world.openfoodfacts.org/">Open Food Facts contributors</a>,{" "}
            <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>.
          </p>
        )}
        <Disclaimer />
        </div>
      </main>
    </>
  );
}
