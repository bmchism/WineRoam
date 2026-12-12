import { ensureBottles } from "../lib/bottleStore";
import TripCta from "../components/TripCta";
import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import AppBar from "../components/AppBar";
import Confetti from "../design/ui/Confetti";
import RatingControl from "../components/RatingControl";
import {
  joinSession,
  getSession,
  submitRatingApi,
  answerQuizApi,
  subscribeSessionAdvanced,
  leaderboardApi,
  type LeaderboardRow,
} from "../lib/api";
import { getIdentity, setIdentity, isEmail } from "../lib/identity";
import { recordTasting } from "../lib/history";
import { enqueue } from "../lib/offline";
import { buildQuiz } from "../lib/quiz";
import { track } from "../lib/analytics";
import { flightFromTastingId, bottlesForFlight, type Flight } from "../data/flights";
import { allowGuestBottles } from "../lib/guestAccess";
import type { Bottle } from "../types";

// Guest view of a live tasting. Joins by code, then follows the host's current
// pour in real time and submits ratings. No account required.
export default function JoinLive() {
  const { code } = useParams();
  const [name, setName] = useState(getIdentity()?.name || "");
  const [email, setEmail] = useState(getIdentity()?.email || "");
  const [note, setNote] = useState("");
  const flightRef = useRef<Flight | null>(null);
  const scores = useRef<Record<string, number>>({});
  const quizRes = useRef<{ c: number; t: number } | null>(null);
  const [joined, setJoined] = useState<{ sessionId: string; participantId: string } | null>(null);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState("live");
  const [bottles, setBottles] = useState<Bottle[]>([]);
  const [score, setScore] = useState(0);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const subRef = useRef<{ unsubscribe?: () => void } | null>(null);

  useEffect(() => () => subRef.current?.unsubscribe?.(), []);

  // Save this guest's tasting under their email so it's there when they return.
  const record = (sid: string) => {
    const f = flightRef.current;
    if (!f) return;
    const vals = Object.values(scores.current).filter((n) => n > 0);
    const avg = vals.length ? Math.round((vals.reduce((x, y) => x + y, 0) / vals.length) * 10) / 10 : 0;
    recordTasting(
      {
        id: `live-${sid}`,
        flightId: f.id,
        title: f.title,
        bottleCount: f.bottleIds.length,
        avgScore: avg,
        quizCorrect: quizRes.current ? quizRes.current.c : null,
        quizTotal: quizRes.current ? quizRes.current.t : null,
        mode: "live",
        createdAt: new Date().toISOString(),
      },
      false
    ).catch(() => {});
  };

  const join = async () => {
    setErr("");
    if (!name.trim()) return setErr("Add the name you want the table to see.");
    if (!isEmail(email)) return setErr("Enter a valid email so we can find your past tastings.");
    setIdentity({ email, name });
    try {
      const p = await joinSession(code!, name.trim());
      setJoined({ sessionId: p.sessionId, participantId: p.participantId });
      const s = await getSession(p.sessionId);
      if (s) {
        setStep(s.currentStep);
        setStatus(s.status);
        await ensureBottles();
        const flight = flightFromTastingId(s.tastingId);
        flightRef.current = flight ?? null;
        const fb = flight ? bottlesForFlight(flight) : [];
        setBottles(fb);
        allowGuestBottles(fb.map((b) => b.id));
      }
      subRef.current = subscribeSessionAdvanced(p.sessionId, (adv) => {
        setStep(adv.currentStep);
        setStatus(adv.status);
        setScore(0);
        setSent(false);
        setNote("");
      });
    } catch (e) {
      setErr((e as Error).message || "Couldn't join. Check the code.");
    }
  };

  if (!joined) {
    return (
      <>
        <AppBar title="Join tasting" />
        <main className="screen">
          <div className="page-title">
            <span className="kicker">Code {code}</span>
            <h1>Join the Tasting</h1>
            <p>Pop in a name and email and you'll follow along with the table. No account needed.</p>
          </div>
          <div className="card stack">
            <input className="field" placeholder="Your name (shown to the table)" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
            <input className="field" type="email" inputMode="email" autoComplete="email" placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <div className="muted" style={{ fontSize: 12.5 }}>
              Your email only brings up your past tastings when you come back. No password, nothing else stored.
            </div>
            {err && <div className="field-error" role="alert">{err}</div>}
            <button className="btn block" onClick={join}>Join →</button>
          </div>
        </main>
      </>
    );
  }

  if (status === "complete") return <FinalBoard sessionId={joined.sessionId} meId={joined.participantId} />;
  if (status === "quiz")
    return (
      <LiveQuiz
        session={joined}
        bottles={bottles}
        onDone={(c, t) => {
          quizRes.current = { c, t };
          record(joined.sessionId);
        }}
      />
    );

  const bottle = bottles[step];
  const rate = async (v: number) => {
    setScore(v);
    if (!bottle) return;
    const input = { sessionId: joined.sessionId, participantId: joined.participantId, bottleId: bottle.id, overall: v };
    try {
      await submitRatingApi(input);
    } catch {
      // Offline / failed — queue it; flushes automatically on reconnect.
      enqueue("rating", input);
    }
    setSent(true);
    scores.current[bottle.id] = v;
    record(joined.sessionId);
  };

  const saveNote = async () => {
    if (!bottle || !note.trim()) return;
    const input = { sessionId: joined.sessionId, participantId: joined.participantId, bottleId: bottle.id, overall: score || undefined, note: note.trim().slice(0, 500) };
    try {
      await submitRatingApi(input);
    } catch {
      enqueue("rating", input);
    }
    setSent(true);
  };

  return (
    <>
      <AppBar title="Live tasting" />
      <main className="screen">
        <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>
          Pour {step + 1}{bottles.length ? ` of ${bottles.length}` : ""} · following the host
        </div>
        {bottle ? (
          <>
            <div className="hero" style={{ background: `linear-gradient(150deg, ${bottle.accent}, ${bottle.accent})`, marginTop: 12 }}>
              <span className="pill" style={{ background: "rgba(255,255,255,.22)" }}><span className="dot" />{bottle.wineType}</span>
              <div className="brand">{bottle.name}</div>
              <div className="nom">{bottle.producer}{bottle.abv ? ` · ${bottle.abv}%` : ""} · {bottle.region}</div>
            </div>
            <div className="section-head"><span className="kicker">Your score</span><h2>Rate this pour</h2></div>
            <div className="card">
              <RatingControl label="Overall" value={score} max={10} accent={bottle.accent} onChange={rate} />
              {sent && <div className="muted" style={{ fontSize: 13, marginTop: 10 }}>✓ Sent to the table</div>}
            </div>
            <div className="card stack" style={{ marginTop: 10 }}>
              <div className="label">Your tasting notes</div>
              <textarea className="field" rows={3} maxLength={500} placeholder="Aroma, flavor, finish: whatever you notice" value={note} onChange={(e) => setNote(e.target.value)} />
              <button className="btn ghost block" disabled={!note.trim()} onClick={saveNote}>Save note</button>
            </div>
          </>
        ) : (
          <div className="stub">
            <div className="icn">🥃</div>
            <h3>Waiting for the host</h3>
            <p>The next pour will appear here automatically.</p>
          </div>
        )}
      </main>
    </>
  );
}

// Live quiz phase — host has flipped the session to status "quiz". Each guest
// runs the same deterministic quiz locally and posts answers to the leaderboard.
function LiveQuiz({
  session,
  bottles,
  onDone,
}: {
  session: { sessionId: string; participantId: string };
  bottles: Bottle[];
  onDone?: (correct: number, total: number) => void;
}) {
  const quiz = useRef(buildQuiz(bottles)).current;
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(quiz.length === 0);
  const shownAt = useRef<number>(Date.now());

  useEffect(() => {
    shownAt.current = Date.now();
  }, [i]);

  if (quiz.length === 0) {
    return (
      <>
        <AppBar title="Quiz" />
        <main className="screen">
          <div className="stub">
            <div className="icn">🧠</div>
            <h3>No quiz for this flight</h3>
            <p>Hang tight. The host will bring you back to the table.</p>
          </div>
        </main>
      </>
    );
  }

  if (done) {
    return (
      <>
        <AppBar title="Quiz" />
        <main className="screen">
          <div className="stub">
            <div className="icn">🏁</div>
            <h3>Answers in!</h3>
            <p>You scored {score} of {quiz.length}. The host is showing the live leaderboard.</p>
          </div>
        </main>
      </>
    );
  }

  const q = quiz[i];
  const answer = (idx: number) => {
    if (picked !== null) return;
    setPicked(idx);
    const right = idx === q.correctIndex;
    if (right) setScore((s) => s + 1);
    track("quiz_answer");
    const ms = Date.now() - shownAt.current;
    answerQuizApi({
      sessionId: session.sessionId,
      participantId: session.participantId,
      questionId: q.id,
      choiceIndex: idx,
      correct: right,
      ms,
    }).catch(() => {
      // Best-effort — a dropped answer just doesn't score on the board.
    });
  };
  const next = () => {
    if (i + 1 >= quiz.length) {
      setDone(true);
      onDone?.(score, quiz.length);
    }
    else {
      setI(i + 1);
      setPicked(null);
    }
  };

  return (
    <>
      <AppBar title="Live quiz" />
      <main className="screen">
        <div className="progress" style={{ marginTop: 6 }}>
          {quiz.map((_, n) => (
            <span key={n} className={`pdot${n === i ? " cur" : ""}${n < i ? " done" : ""}`} />
          ))}
        </div>
        <div className="page-title" style={{ marginTop: 14 }}>
          <span className="kicker">Question {i + 1} of {quiz.length}</span>
          <h1 style={{ fontSize: 24 }}>{q.text}</h1>
        </div>
        <div className="list" style={{ marginTop: 18 }}>
          {q.options.map((opt, idx) => {
            const state =
              picked === null
                ? ""
                : idx === q.correctIndex
                ? " right"
                : idx === picked
                ? " wrong"
                : " dim";
            return (
              <button key={idx} className={`opt tap${state}`} disabled={picked !== null} onClick={() => answer(idx)}>
                <span className="opt-key">{String.fromCharCode(65 + idx)}</span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <>
            <div className="card" style={{ marginTop: 16 }}>
              <p className="lead" style={{ margin: 0 }}>
                {picked === q.correctIndex ? "✅ Correct. " : "❌ Not quite. "}
                {q.explanation}
              </p>
            </div>
            <button className="btn block" style={{ marginTop: 14 }} onClick={next}>
              {i + 1 >= quiz.length ? "Finish →" : "Next question →"}
            </button>
          </>
        )}
      </main>
    </>
  );
}

// Winner ceremony: the host ends the night, everyone sees the podium.
export function FinalBoard({ sessionId, meId }: { sessionId: string; meId?: string }) {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  useEffect(() => {
    let alive = true;
    const tick = () =>
      leaderboardApi(sessionId).then((r) => alive && setRows(sortBoard(r))).catch(() => {});
    tick();
    const t = setInterval(tick, 4000);
    return () => { alive = false; clearInterval(t); };
  }, [sessionId]);
  const win = rows[0];
  return (
    <>
      <AppBar title="Final results" />
      <main className="screen">
        {win && <Confetti />}
        <div className="winner-card">
          <span className="crown" aria-hidden>Winner</span>
          <h1>{win ? win.displayName : "No winner yet"}</h1>
          <p style={{ fontWeight: 700 }}>
            {win
              ? `Crowned winner with ${win.correct} of ${win.total} on the quiz.${meId && win.participantId === meId ? " That's you!" : ""}`
              : "No quiz answers were recorded this time."}
          </p>
        </div>
        {rows.length > 0 && (
          <div className="card stack">
            {rows.map((row, n) => (
              <div key={row.participantId} className="bar-row">
                <span className="bar-name">{n === 0 ? "🥇" : n === 1 ? "🥈" : n === 2 ? "🥉" : `${n + 1}.`} {row.displayName}{row.participantId === meId ? " (you)" : ""}</span>
                <span className="bar-track"><span className="bar-fill" style={{ width: `${row.total ? (row.correct / row.total) * 100 : 0}%`, background: "var(--amber)" }} /></span>
                <span className="bar-score">{row.correct}/{row.total}</span>
              </div>
            ))}
          </div>
        )}
        <TripCta />
        <Link to="/profile" className="btn ghost block" style={{ marginTop: 16, textAlign: "center" }}>See your past tastings</Link>
      </main>
    </>
  );
}
export function sortBoard(rows: LeaderboardRow[]): LeaderboardRow[] {
  return [...rows].sort((x, y) => y.correct - x.correct || x.avgMs - y.avgMs);
}
