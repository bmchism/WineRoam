import TripCta from "../components/TripCta";
import { Link } from "react-router-dom";
import LegalFooter from "../components/LegalFooter";
import Wordmark from "../design/ui/Wordmark";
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
const PHOTOS = [1, 2, 3, 4].map((n) => `url("/photos/tile${n}.webp")`);

export default function Landing() {
  useBottlesReady();
  const [lead, ...rest] = SPIRIT.headline;
  const last = rest.pop() ?? "";
  const flights = curatedFlights.slice(0, 4);
  const others = SPIRIT_SITES.filter((s) => s.id !== SPIRIT.id);

  return (
    <div className="rl">
      <header className="rl-bar">
        <Wordmark />
        <Button variant="secondary" to="/profile">My tastings</Button>
      </header>

      <main id="main-content">
        <section className="rl-hero">
          <div className="rl-in">
            <div className="rl-top">
              <span className="rl-pill">Free. No account.</span>
              <div className="rl-join"><span aria-hidden>Have a code?</span><JoinBox /></div>
            </div>
            <h1>{[lead, ...rest].join(" ")} <em>{last}</em></h1>
            <p className="rl-sub">{SPIRIT.sub}</p>
            <div className="rl-links">
              <Link to="/tastings">Start a tasting</Link>
              <Link to="/catalog">Browse the bottles</Link>
            </div>
            <div className="rl-tiles">
              {flights.map((f, i) => (
                <Link key={f.id} to={`/taste/${f.id}/setup`} className="rl-tile" style={{ backgroundImage: `var(--photo-shade), ${PHOTOS[i]}` }}>{f.title}</Link>
              ))}
            </div>
          </div>
        </section>

        <section className="rl-sec" aria-labelledby="flights">
          <h2 id="flights">Flights ready to pour</h2>
          <p>Pick a lineup and go, or build your own from the full catalog.</p>
          <div className="rl-cards">
            {flights.map((f, i) => (
              <Link key={f.id} to={`/taste/${f.id}/setup`} className="card tap rl-card">
                <div className="rl-card-photo" style={{ backgroundImage: PHOTOS[i] }}>
                  <span>{bottlesForFlight(f).length || f.bottleIds.length} pours</span>
                </div>
                <div className="rl-card-body">
                  <h3>{f.title}</h3>
                  <p>{f.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="rl-sec" aria-labelledby="how">
          <h2 id="how">How a night runs</h2>
          <p>Six steps from first pour to final bow. Works with any size group.</p>
          <ol className="rl-steps">
            {STEPS.map((s, i) => (
              <li key={s.t} className="card rl-step"><span className="n" aria-hidden>{i + 1}</span><h3>{s.t}</h3><p>{s.d}</p></li>
            ))}
          </ol>
        </section>

        <section className="rl-sec"><TripCta /></section>

        <section className="rl-sec" aria-labelledby="others">
          <h2 id="others">Rather drink something else?</h2>
          <p>Same game, different glass.</p>
          <div className="rl-others">
            {others.map((s) => <a key={s.id} href={s.href} className="btn secondary">{s.name}</a>)}
          </div>
        </section>
      </main>

      <section className="rl-final">
        <div className="rl-in">
          <h2>Who's got the best palate?</h2>
          <Button to="/tastings">Start a tasting</Button>
          <p className="legal">Free and open. Your email only brings up your past tastings. We store nothing else about you.</p>
        </div>
        <LegalFooter />
      </section>
    </div>
  );
}
