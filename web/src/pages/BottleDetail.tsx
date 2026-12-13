import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Navigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import AppBar from "../components/AppBar";
import AfBadge from "../components/AfBadge";
import { countryOf, flag, foodIcon, typeColor } from "../lib/wineStyle";
import "../design/wine.css";
import BottleVisual from "../components/BottleVisual";
import NotesReviews from "../components/NotesReviews";
import Disclaimer from "../components/Disclaimer";
import { getBottle, uploadBottlePhoto, setBottleImageUrl } from "../lib/api";

import { isApiConfigured } from "../lib/config";
import { wineries } from "../data/wineries";
import { isFavorite, toggleFavorite } from "../lib/favorites";
import { listMyShelf, setShelf as setShelfApi, bottlePopularity, type ShelfStatus } from "../lib/api";
import BottleCard from "../components/BottleCard";
import { allBottles, useBottlesReady } from "../lib/bottleStore";
import { similarBottles } from "../lib/recommend";
import { useAuth } from "../lib/auth";
import { useToast } from "../components/Toast";
import type { Bottle } from "../types";
import type { CSSProperties } from "react";

const SHELF: { v: ShelfStatus; label: string; icon: string }[] = [
  { v: "owned", label: "Own it", icon: "🏠" },
  { v: "wishlist", label: "Want it", icon: "✨" },
  { v: "tasted", label: "Tasted", icon: "✓" },
];

function Spec({ k, v, full }: { k: string; v?: string; full?: boolean }) {
  if (!v) return null;
  return (
    <div className={`spec${full ? " full" : ""}`}>
      <div className="k">{k}</div>
      <div className="v">{v}</div>
    </div>
  );
}

const BODY = ["Very light-bodied", "Light-bodied", "Medium-bodied", "Full-bodied", "Very full-bodied"];
const ACIDITY = ["Low", "Medium", "High"];

function Meter({ label, value, scale }: { label: string; value?: string; scale: string[] }) {
  const level = value ? scale.indexOf(value) + 1 : 0;
  if (!level) return null;
  return (
    <div className="meter">
      <b>{label}</b>
      <span className="bar" aria-hidden>{scale.map((s, i) => <i key={s} className={i < level ? "on" : ""} />)}</span>
      <span>{value!.replace("-bodied", "")}</span>
    </div>
  );
}

export default function BottleDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [bottle, setBottle] = useState<Bottle | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [fav, setFav] = useState(false);
  const [shelf, setShelf] = useState<ShelfStatus | null>(null);
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const ready = useBottlesReady();
  const [pop, setPop] = useState<Map<string, number>>(new Map());
  useEffect(() => { bottlePopularity().then(setPop).catch(() => {}); }, []);
  const recs = useMemo(
    () => (bottle ? similarBottles(bottle, allBottles(), pop) : []),
    [bottle, ready, pop]
  );

  useEffect(() => {
    if (id) setFav(isFavorite(id));
  }, [id]);
  useEffect(() => {
    if (!id || !user) return;
    listMyShelf().then((s) => setShelf(s.find((x) => x.bottleId === id)?.status ?? null)).catch(() => {});
  }, [id, user]);
  const pickShelf = async (v: ShelfStatus) => {
    if (!id) return;
    const next = shelf === v ? null : v;
    setShelf(next); // optimistic
    try {
      await setShelfApi(id, next);
      toast.show(next ? `Added to your shelf · ${next}` : "Removed from shelf", "ok");
    } catch (e) {
      toast.show((e as Error).message, "err");
    }
  };
  const [burst, setBurst] = useState(0);
  const toggleFav = async () => {
    if (!id) return;
    const next = !fav;
    setFav(next); // optimistic
    if (next) {
      setBurst((b) => b + 1);
      if (navigator.vibrate) navigator.vibrate(20);
    }
    const on = await toggleFavorite(id, !!user);
    setFav(on);
  };

  const addByUrl = async () => {
    if (!bottle) return;
    const url = window.prompt("Paste a public photo URL for this bottle:");
    if (!url) return;
    setUploading(true);
    try {
      await setBottleImageUrl(bottle.id, url.trim());
      setBottle({ ...bottle, imageUrl: url.trim() });
    } catch {
      /* ignore */
    } finally {
      setUploading(false);
    }
  };

  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !bottle) return;
    setUploading(true);
    try {
      const url = await uploadBottlePhoto(bottle.id, file);
      setBottle({ ...bottle, imageUrl: url });
    } catch {
      /* ignore — keep icon */
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    let on = true;
    if (!id) return;
    getBottle(id).then((b) => {
      if (!on) return;
      setBottle(b);
      setLoading(false);
    });
    return () => {
      on = false;
    };
  }, [id]);

  if (loading)
    return (
      <>
        <AppBar title="Bottle" back />
        <main className="screen">
          <div className="muted" style={{ padding: "40px 4px" }}>Loading…</div>
        </main>
      </>
    );
  if (!bottle) return <Navigate to="/catalog" replace />;
  const winery = wineries[bottle.wineryId];

  const photo = bottle.imageUrl || bottle.imageKeys?.[0];

  return (
    <>
      <AppBar title={bottle.brand} back />
      <main className="screen">
        <div style={{ alignSelf: "flex-end", position: "relative" }}>
          <button
            className="chip tap"
            aria-pressed={fav}
            onClick={toggleFav}
            style={{ display: "inline-flex", gap: 6, background: fav ? "var(--ink)" : undefined, color: fav ? "var(--cream)" : undefined, borderColor: fav ? "var(--ink)" : undefined }}
          >
            {fav ? "★ Saved" : "☆ Save to favorites"}
          </button>
          <AnimatePresence>
            {burst > 0 && (
              <motion.span
                key={burst}
                className="fav-burst"
                initial={{ opacity: 1, scale: 0.4, y: 0 }}
                animate={{ opacity: 0, scale: 1.8, y: -26 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                onAnimationComplete={() => setBurst(0)}
                aria-hidden
              >★</motion.span>
            )}
          </AnimatePresence>
        </div>
        {user && (
          <div className="shelf-row" role="group" aria-label="Add to my shelf">
            {SHELF.map((s) => (
              <button
                key={s.v}
                className={`shelf-btn${shelf === s.v ? " on" : ""}`}
                onClick={() => pickShelf(s.v)}
                aria-pressed={shelf === s.v}
              >
                <span aria-hidden>{s.icon}</span> {s.label}
              </button>
            ))}
          </div>
        )}
        {isApiConfigured && user && (
          <>
            <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />
            <div style={{ display: "flex", gap: 8 }}>
              <button className="photo-add tap" style={{ flex: 1 }} disabled={uploading} onClick={() => fileRef.current?.click()}>
                {uploading ? "Uploading…" : bottle.imageUrl ? "📷 Replace photo" : "📷 Add a photo"}
              </button>
              <button className="photo-add tap" style={{ flex: 1 }} disabled={uploading} onClick={addByUrl}>
                🔗 Photo URL
              </button>
            </div>
          </>
        )}
        <motion.div
          className="hero wine-hero"
          style={{ background: `linear-gradient(160deg, ${typeColor(bottle.wineType)}, color-mix(in srgb, ${typeColor(bottle.wineType)} 55%, var(--wine-all)))` }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <span className="pill" style={{ background: "var(--glass)" }}>
            <span className="dot" />
            {bottle.wineType}
          </span>
          <div className="hero-art">
            {photo ? (
              <img src={photo} alt={`Bottle of ${bottle.name}`} />
            ) : (
              <BottleVisual name={bottle.producer} accent={bottle.accent} type={bottle.wineType} size={220} />
            )}
          </div>
          <div className="brand">{bottle.name}</div>
          <div className="nom">
            {flag(countryOf(bottle.region))} {[winery?.name ?? bottle.producer, bottle.region].filter(Boolean).join(" · ")}
          </div>
          {bottle.abv ? (
            <div className="stat-row">
              <div className="stat">
                {/* LWIN imports take ABV from X-Wines, one figure across vintages */}
                <div className="n">{bottle.abv}%</div>
                <div className="l">{bottle.id.startsWith("lwin-") ? "Approx. ABV" : "ABV"}</div>
              </div>
            </div>
          ) : null}
        </motion.div>
        {photo?.includes("images.openfoodfacts.org") && (
          <p className="photo-credit">
            Photo: <a href={offPage(photo)}>Open Food Facts contributors</a>,{" "}
            <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>. Label or vintage may differ.
          </p>
        )}
        <div className="meters" style={{ "--c": typeColor(bottle.wineType) } as CSSProperties}>
          <Meter label="Body" value={bottle.body} scale={BODY} />
          <Meter label="Acidity" value={bottle.acidity} scale={ACIDITY} />
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap", alignItems: "center" }}>
          {bottle.organic && <AfBadge size="md" asLink />}
          {bottle.verified === false && (
            <span className="badge" style={{ background: "var(--warning-bg)", color: "var(--amber)" }}>
              Pending review
            </span>
          )}
        </div>

        {!bottle.id.startsWith("lwin-") && bottle.verified === false && (
          <p className="ai-note">
            The description, aromas, flavors and ABV for this wine were written by AI and have not been checked.
          </p>
        )}

        {bottle.tastingNotes && (
          <div className="notes">
            <span className="qt">“</span>
            {bottle.tastingNotes}
          </div>
        )}

        {bottle.aromas.length > 0 && (
          <>
            <div className="section-head">
              <span className="kicker">On the nose</span>
              <h2>Aromas</h2>
            </div>
            <div className="tags">
              {bottle.aromas.map((a) => (
                <span className="tag" key={a}>
                  {a}
                </span>
              ))}
            </div>
          </>
        )}

        {bottle.flavors.length > 0 && (
          <>
            <div className="section-head">
              <span className="kicker">On the palate</span>
              <h2>Flavors</h2>
            </div>
            <div className="tags">
              {bottle.flavors.map((f) => (
                <span className="tag solid" key={f}>
                  {f}
                </span>
              ))}
            </div>
          </>
        )}

        <div className="section-head">
          <span className="kicker">In the bottle</span>
          <h2>Details</h2>
        </div>
        <div className="spec-grid">
          <Spec k="Region" v={bottle.region} />
          {bottle.fermentation && <Spec k="Fermentation" v={bottle.fermentation} full />}
          {bottle.aging && <Spec k="Aging" v={bottle.aging} full />}
        </div>
        {bottle.grapes?.length ? (
          <>
            <div className="section-head">
              <span className="kicker">Meet the</span>
              <h2>Grapes</h2>
            </div>
            <div className="grape-pills" style={{ "--c": typeColor(bottle.wineType) } as CSSProperties}>
              {bottle.grapes.map((g) => <span key={g}>🍇 {g}</span>)}
            </div>
          </>
        ) : null}
        {bottle.pairings?.length ? (
          <>
            <div className="section-head">
              <span className="kicker">On the table</span>
              <h2>Pairs with</h2>
            </div>
            <div className="pairs" style={{ "--c": typeColor(bottle.wineType) } as CSSProperties}>
              {bottle.pairings.map((food) => (
                <div className="pair" key={food}>
                  <span aria-hidden>{foodIcon(food)}</span>
                  {food}
                </div>
              ))}
            </div>
          </>
        ) : null}
        {bottle.id.startsWith("lwin-") && (
          <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>
            Listing from <a href="https://www.liv-ex.com/lwin/">Liv-ex LWIN</a> (CC BY 4.0, adapted). ABV, body,
            acidity and pairings, where shown, come from <a href="https://github.com/rogerioxavier/X-Wines">X-Wines</a> (CC0;
            de Azambuja, Morais and Filipe, 2023). They may vary by vintage.
          </p>
        )}

        {bottle.story && (
          <>
            <div className="section-head">
              <span className="kicker">The story</span>
              <h2>{bottle.brand}</h2>
            </div>
            <div className="card">
              <p className="lead" style={{ margin: 0 }}>
                {bottle.story}
              </p>
            </div>
          </>
        )}

        {winery && (winery.winemaker || winery.grapes) && (
          <div className="card" style={{ marginTop: 12 }}>
            <span className="kicker">Winery</span>
            <h3 style={{ fontFamily: "var(--serif)", margin: "6px 0 6px" }}>
              {winery.name}
            </h3>
            {winery.winemaker && (
              <p className="muted" style={{ margin: "0 0 4px", fontSize: 14 }}>
                Winemaker: {winery.winemaker}
              </p>
            )}
            {winery.grapes && (
              <p className="muted" style={{ margin: 0, fontSize: 14 }}>
                Key grapes: {winery.grapes.join(", ")}
              </p>
            )}
          </div>
        )}

        <NotesReviews bottleId={bottle.id} accent={bottle.accent} />

        <div className="section-head"><span className="kicker">Find a bottle</span><h2>Where to Buy</h2></div>
        <div className="card stack">
          <a className="btn ghost block" href={`https://www.wine-searcher.com/find/${encodeURIComponent(bottle.name)}`} target="_blank" rel="noopener noreferrer" style={{ textAlign: "center" }}>🔎 Search Wine‑Searcher</a>
          <a className="btn ghost block" href={`https://www.google.com/search?tbm=shop&q=${encodeURIComponent(bottle.name + " wine")}`} target="_blank" rel="noopener noreferrer" style={{ textAlign: "center" }}>🛒 Compare on Google Shopping</a>
          <div className="muted" style={{ fontSize: 12 }}>Live search: prices and availability vary by region.</div>
        </div>

        {user && recs.length > 0 && (
          <>
            <div className="section-head"><span className="kicker">If you like this</span><h2>You might also like</h2></div>
            <div className="list">
              {recs.map((b, i) => <BottleCard key={b.id} bottle={b} index={Math.min(i, 4)} />)}
            </div>
          </>
        )}
        <Disclaimer />
      </main>
    </>
  );
}

// Open Food Facts image paths carry the barcode: /products/301/762/042/2003/…
function offPage(url: string) {
  const path = url.split("/products/")[1] ?? "";
  const code = path.split("/").slice(0, -1).join("");
  return `https://world.openfoodfacts.org/product/${code}`;
}
