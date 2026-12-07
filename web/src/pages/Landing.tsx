import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import LegalFooter from "../components/LegalFooter";
import Wordmark from "../design/ui/Wordmark";
import PourGlass from "../design/ui/PourGlass";
import JoinBox from "../design/ui/JoinBox";
import Button from "../design/ui/Button";
import { SPIRIT, SPIRIT_SITES } from "../lib/spirit";
import { curatedFlights, bottlesForFlight } from "../data/flights";
import { useBottlesReady } from "../lib/bottleStore";

const STEPS = [
  { t: "Learn it", d: `A quick, snob-free crash course on ${SPIRIT.name.toLowerCase()}.` },
  { t: "Build a flight", d: "Grab a ready-made lineup or pick your own bottles." },
  { t: "Invite", d: "Share a QR code or link. Guests join with just a name." },
  { t: "Taste and score", d: "Everyone rates each pour and jots notes on their phone." },
  { t: "Quiz the table", d: "See who actually remembers what they drank." },
  { t: "Crown a winner", d: "Leaderboard, confetti, bragging rights." },
];
const DOTS = ["var(--primary)", "var(--accent-1)", "var(--accent-2)", "var(--ink)", "var(--primary)", "var(--accent-1)"];

export default function Landing() {
  useBottlesReady();
  const reduce = useReducedMotion();
  const flights = curatedFlights.slice(0, 4);
  const others = SPIRIT_SITES.filter((s) => s.id !== SPIRIT.id);

  return (
    <div className="pop-land">
      <header className="pop-hero">
        <div className="pop-in">
          <div className="pop-bar">
            <Wordmark />
            <Button variant="secondary" to="/profile">My tastings</Button>
          </div>
          <div className="pop-grid">
            <div>
              <h1 className="pop-h1" aria-label={SPIRIT.headline.join(" ")}>
                {SPIRIT.headline.map((w, i) => (
                  <motion.span key={w} className={`l${i + 1}`} aria-hidden
                    initial={reduce ? false : { opacity: 0, y: 36 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + i * 0.12, type: "spring", stiffness: 170, damping: 15 }}>{w}</motion.span>
                ))}
              </h1>
              <p className="pop-sub">{SPIRIT.sub}</p>
              <div className="pop-cta">
                <Button to="/tastings">Start a tasting</Button>
                <JoinBox />
              </div>
            </div>
            <div className="pop-glass">
              <PourGlass />
              <span className="pop-sticker s1">Free. No account.</span>
              <span className="pop-sticker s2">Score every pour</span>
              <span className="pop-sticker s3">Crown a winner</span>
            </div>
          </div>
        </div>
      </header>

      <main id="main-content">
        <section className="pop-sec" aria-labelledby="how">
          <h2 id="how">How a night runs</h2>
          <p>Six steps from first pour to final bow. Works with any size group.</p>
          <ol className="pop-steps" style={{ listStyle: "none", padding: 0 }}>
            {STEPS.map((s, i) => (
              <li key={s.t} className="pop-step"><span className="n" aria-hidden>{i + 1}</span><h3>{s.t}</h3><p>{s.d}</p></li>
            ))}
          </ol>
        </section>

        <section className="pop-sec" aria-labelledby="flights">
          <h2 id="flights">Flights ready to pour</h2>
          <p>Pick a lineup and go. Or build your own from the full catalog.</p>
          <div className="pop-flights">
            {flights.map((f) => (
              <Link key={f.id} to={`/taste/${f.id}/setup`} className="card tap pop-flight">
                <h3>{f.title}</h3>
                <p>{f.subtitle}</p>
                <div className="pop-dots">
                  {f.bottleIds.slice(0, 6).map((b, i) => <i key={b} style={{ background: DOTS[i % DOTS.length] }} />)}
                  <em>{bottlesForFlight(f).length || f.bottleIds.length} pours</em>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="pop-sec" aria-labelledby="others">
          <h2 id="others">Rather drink something else?</h2>
          <p>Same game, different glass.</p>
          <div className="pop-others">
            {others.map((s) => <a key={s.id} href={s.href} className="pop-other">{s.name}</a>)}
          </div>
        </section>
      </main>

      <section className="pop-final">
        <div className="pop-in">
          <h2>Who's got the best palate?</h2>
          <Button to="/tastings">Start a tasting</Button>
          <p className="legal">Free and open. Your email only brings up your past tastings. We store nothing else about you.</p>
        </div>
        <LegalFooter />
      </section>
    </div>
  );
}
