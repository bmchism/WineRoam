import { useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { AgaveMark, BookIcon, UsersIcon, GlassIcon } from "../icons";
import AuthForm from "../components/AuthForm";
import LegalFooter from "../components/LegalFooter";
import { useAuth } from "../lib/auth";

// Colorful, photo-rich agave shot for the hero (Wikimedia Commons, CC). Falls
// back to a gradient if it fails to load (see .land-hero-photo.noimg).
const HERO_IMG =
  "https://commons.wikimedia.org/wiki/Special:FilePath/Paisaje_agavero_(Tequila,_Jalisco)_1.jpg?width=1100";

// Positioned as a group activity first — the app is the excuse to gather.
const OCCASIONS = [
  { emoji: "🍽️", title: "Dinner parties", body: "A built-in icebreaker between courses — pour, score, and debate.", c: "#c2742a", c2: "#8a4d14" },
  { emoji: "🤝", title: "Team building", body: "A relaxed, hands-on activity that actually gets people talking.", c: "#5E8C7D", c2: "#3c6457" },
  { emoji: "🥂", title: "Friends night", body: "Skip the same old bar — host a guided flight right on the couch.", c: "#9c5bb0", c2: "#6d3a80" },
];

const FEATURES = [
  { Icon: BookIcon, title: "Learn about Tequila", body: "What it is, how it's made, and what makes each pour different — no snobbery required.", c: "#6f9450", c2: "#41602f" },
  { Icon: UsersIcon, title: "Host live tastings", body: "Everyone joins by QR on their phones, rates each pour together, and scores reveal at once.", c: "#c2742a", c2: "#8a4d14" },
  { Icon: GlassIcon, title: "Score & quiz", body: "Rate color, aroma, palate, and finish — then a quick quiz crowns the night's tequila expert.", c: "#5E8C7D", c2: "#3c6457" },
];

export default function Landing() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  // Where to land after auth: the gated page the visitor was sent here from, else home.
  const next = params.get("next") || "/home";
  const authToken = params.get("auth_token");
  const done = () => nav(next, { replace: true });

  // Signed-in users skip the nav-less marketing page and land in the app.
  // Also skip if auth_token present (SSO handoff from another app in progress).
  useEffect(() => {
    if ((user || authToken) && !loading) nav(next, { replace: true });
  }, [user, loading, nav, next, authToken]);

  if (loading || user || authToken) return <div className="screen"></div>;

  return (
    <div className="landing">
      <motion.header
        className="land-hero"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="land-hero-photo">
          <img
            src={HERO_IMG}
            alt="Blue agave fields at golden hour in Tequila, Jalisco"
            loading="eager"
            referrerPolicy="no-referrer"
            onError={(e) => (e.currentTarget.closest(".land-hero-photo") as HTMLElement)?.classList.add("noimg")}
          />
        </div>
        <div className="land-hero-overlay">
          <div className="land-mark"><AgaveMark size={30} /> <span>Tequila Roam</span></div>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.45 }}>
            Learn it.<br />Taste it.<br />Host it.
          </motion.h1>
          <p className="land-hero-sub">
            Turn any get-together into a guided tequila tasting — pour, score each
            sip together, and crown a winner. No expertise needed.
          </p>
          <Link to="/home" className="btn land-hero-cta">Start your free tasting →</Link>
        </div>
      </motion.header>

      <section className="land-occasions">
        <div className="section-head land-center">
          <span className="kicker">Bring the table together</span>
          <h2>Made for a group</h2>
        </div>
        <div className="occ-grid">
          {OCCASIONS.map((o, i) => (
            <motion.div
              key={o.title}
              className="occ-tile"
              style={{ background: `linear-gradient(150deg, ${o.c}, ${o.c2})` }}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              whileHover={{ y: -5 }}
              whileTap={{ scale: 0.98 }}
            >
              <span className="occ-emoji" aria-hidden>{o.emoji}</span>
              <div className="occ-title">{o.title}</div>
              <div className="occ-body">{o.body}</div>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="land-features">
        <div className="section-head land-center">
          <span className="kicker">How a night runs</span>
          <h2>Everything you need</h2>
        </div>
        {FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            className="land-feature"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.04 }}
            whileHover={{ y: -3 }}
          >
            <span className="land-ficon" style={{ background: `linear-gradient(150deg, ${f.c}, ${f.c2})` }}>
              <f.Icon size={22} />
            </span>
            <div>
              <div className="land-ftitle">{f.title}</div>
              <div className="land-fbody">{f.body}</div>
            </div>
          </motion.div>
        ))}
      </section>

      <section className="land-about">
        <div className="section-head land-center">
          <span className="kicker">What it is</span>
          <h2>Your tequila companion</h2>
        </div>
        <p className="land-sub land-center-text">
          Tequila Roam is a guided home for additive-free tequila. Build a flight,
          pour with friends, and let the app walk the table through color, aroma,
          palate, and finish — then test what everyone learned with a quiz. Keep
          private notes on every bottle and publish reviews to the community when
          you're ready. An account keeps your shelf, history, and notes in sync
          across devices.
        </p>
      </section>

      <section id="join" className="land-auth">
        <div className="section-head" style={{ textAlign: "center" }}>
          <span className="kicker">Optional</span>
          <h2>Sign in to sync</h2>
        </div>
        <AuthForm onDone={done} />
        <p className="muted" style={{ textAlign: "center", fontSize: 13, marginTop: 12 }}>
          Everything is free and open — no account needed. Sign in only if you want
          your shelf, history, and notes synced across devices. Been here before?{" "}
          <Link to="/profile" style={{ color: "inherit", textDecoration: "underline" }}>Find your past tastings</Link>.
        </p>
      </section>

      <LegalFooter />
    </div>
  );
}
