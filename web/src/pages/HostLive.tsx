import { ensureBottles } from "../lib/bottleStore";
import { mailtoUrl, smsUrl } from "../lib/share";
import { useEffect, useState } from "react";
import { useParams, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import AppBar from "../components/AppBar";
import CountUp from "../components/CountUp";
import Qr from "../components/Qr";
import { getSession, advanceSession, subscribeRating, leaderboardApi, type LeaderboardRow } from "../lib/api";
import { flightFromTastingId, bottlesForFlight } from "../data/flights";
import { useAuth } from "../lib/auth";
import { FinalBoard, sortBoard } from "./JoinLive";
import { hostScript, ritualSteps } from "../lib/talkTrack";
import { track } from "../lib/analytics";
import type { TastingSession, Rating, Bottle } from "../types";

// Host console for a live session: shows the join QR/code and drives the room.
export default function HostLive() {
  const { sessionId } = useParams();
  const [session, setSession] = useState<TastingSession | null>(null);
  const [bottles, setBottles] = useState<Bottle[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [err, setErr] = useState(false);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [inviteMsg, setInviteMsg] = useState("");
  const [board, setBoard] = useState<LeaderboardRow[]>([]);
  const [showScript, setShowScript] = useState(true);
  const [moveErr, setMoveErr] = useState("");
  const { user } = useAuth();

  useEffect(() => {
    if (!sessionId) return;
    getSession(sessionId)
      .then(async (s) => {
        if (!s) return setErr(true);
        setSession(s);
        track("live_hosted");
        await ensureBottles();
        const flight = flightFromTastingId(s.tastingId);
        setBottles(flight ? bottlesForFlight(flight) : []);
      })
      .catch(() => setErr(true));
    const sub = subscribeRating(sessionId, (r) => setRatings((prev) => [...prev, r]));
    return () => sub?.unsubscribe?.();
  }, [sessionId]);

  // While the quiz is live, poll the shared leaderboard so the host screen
  // reflects guests' answers as they come in.
  useEffect(() => {
    if (!sessionId || session?.status !== "quiz") return;
    let alive = true;
    const tick = () =>
      leaderboardApi(sessionId)
        .then((rows) => alive && setBoard(sortBoard(rows)))
        .catch(() => {});
    tick();
    const t = setInterval(tick, 4000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [sessionId, session?.status]);

  if (err) return <Navigate to="/tastings" replace />;
  if (!session) {
    return (
      <>
        <AppBar title="Host" back />
        <main className="screen"><div className="muted" style={{ padding: "40px 4px" }}>Starting session…</div></main>
      </>
    );
  }

  const joinUrl = `${window.location.origin}/join/${session.joinCode}`;
  const bottle = bottles[session.currentStep];
  const cur = ratings.filter((r) => bottle && r.bottleId === bottle.id && r.overall);
  const avg = cur.length ? Math.round((cur.reduce((s, r) => s + (r.overall || 0), 0) / cur.length) * 10) / 10 : 0;

  const move = async (step: number, status: string) => {
    try {
      setSession(await advanceSession(session.sessionId, step, status));
      setMoveErr("");
    } catch {
      setMoveErr("Couldn't move the tasting. Use the device that started it, and check your connection.");
    }
  };
  const next = () => move(session.currentStep + 1, "live");
  const startQuiz = () => move(session.currentStep, "quiz");
  const backToTasting = () => move(session.currentStep, "live");
  const crown = () => move(session.currentStep, "complete");
  if (session.status === "complete") return <FinalBoard sessionId={session.sessionId} />;
  const quizMode = session.status === "quiz";

  const copy = () => navigator.clipboard?.writeText(joinUrl);

  const invite = () => {
    if (!email && !phone) return;
    const message = `Join my wine tasting: ${joinUrl} (code ${session.joinCode})`;
    window.location.href = email ? mailtoUrl(email, "Join my wine tasting", message) : smsUrl(phone, message);
    setInviteMsg(email ? "Opened your email app. Press send there." : "Opened your text app. Press send there.");
  };

  return (
    <>
      <AppBar title="Hosting" back />
      <main className="screen">
        {moveErr && <div role="alert" className="muted" style={{ color: "var(--error)", padding: "8px 4px" }}>{moveErr}</div>}
        <div className="page-title">
          <span className="kicker">Live · code {session.joinCode}</span>
          <h1>Scan to Join</h1>
          <p>Guests scan or open the link, no account needed.</p>
        </div>

        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ display: "grid", placeItems: "center", padding: "8px 0" }}>
            <Qr value={joinUrl} />
          </div>
          <div style={{ fontFamily: "var(--serif)", fontSize: 26, letterSpacing: 4, marginTop: 8 }}>{session.joinCode}</div>
          <button className="btn ghost block" style={{ marginTop: 12 }} onClick={copy}>Copy join link</button>
        </div>

        {user && <div className="card stack" style={{ marginTop: 12 }}>
          <div style={{ fontWeight: 600, fontSize: 14.5 }}>Invite directly</div>
          <input className="field" type="email" placeholder="Email (optional)" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="field" type="tel" placeholder="Phone, e.g. +15551234567 (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <button className="btn block" disabled={!email && !phone} onClick={invite}>
            Send invite
          </button>
          {inviteMsg && <div className="muted" style={{ fontSize: 13 }}>{inviteMsg}</div>}
        </div>}

        {quizMode ? (
          <>
            <div className="section-head">
              <span className="kicker">Live quiz</span>
              <h2>Leaderboard</h2>
            </div>
            {board.length === 0 ? (
              <div className="card"><div className="muted" style={{ fontSize: 14 }}>Waiting for the first answers…</div></div>
            ) : (
              <div className="card stack">
                {board.map((row, n) => (
                  <motion.div
                    key={row.participantId}
                    layout
                    className="bar-row"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(n, 8) * 0.04 }}
                  >
                    <span className="bar-name">{n + 1}. {row.displayName}</span>
                    <span className="bar-track">
                      <span className="bar-fill" style={{ width: `${row.total ? (row.correct / row.total) * 100 : 0}%`, background: "var(--amber)" }} />
                    </span>
                    <span className="bar-score"><CountUp value={row.correct} duration={0.5} />/{row.total}</span>
                  </motion.div>
                ))}
              </div>
            )}
            <button className="btn block" style={{ marginTop: 16 }} onClick={crown} disabled={board.length === 0}>
              🏆 Crown the winner
            </button>
            <button className="btn ghost block" style={{ marginTop: 10 }} onClick={backToTasting}>
              ← Back to tasting
            </button>
          </>
        ) : (
          <>
            <div className="section-head">
              <span className="kicker">Pour {session.currentStep + 1} of {bottles.length}</span>
              <h2>{bottle ? bottle.name : "-"}</h2>
            </div>
            {bottle && (
              <div className="card">
                <div className="muted" style={{ fontSize: 14 }}>{bottle.wineType} · {bottle.producer}{bottle.abv ? ` · ${bottle.abv}%` : ""}</div>
                <div className="bar-row" style={{ marginTop: 12 }}>
                  <span className="bar-name">Table</span>
                  <span className="bar-track"><span className="bar-fill" style={{ width: `${avg * 10}%`, background: bottle.accent }} /></span>
                  <span className="bar-score">{avg || "-"}</span>
                </div>
                <div className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>{cur.length} rating{cur.length === 1 ? "" : "s"} in</div>
              </div>
            )}

            {bottle && (
              <>
                <div className="section-head" style={{ marginBottom: 4 }}>
                  <span className="kicker">For the host</span>
                  <h2 style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span>Talk Track</span>
                    <button className="chip" style={{ background: "none", border: "none", color: "var(--muted)", cursor: "pointer", fontSize: 13 }} onClick={() => setShowScript((s) => !s)}>
                      {showScript ? "Hide" : "Show"}
                    </button>
                  </h2>
                </div>
                {showScript && (
                  <>
                    <div className="card stack">
                      {hostScript(bottle, session.currentStep + 1, bottles.length).map((line, n) => (
                        <p key={n} className="lead" style={{ margin: 0, fontSize: 15 }}>{line}</p>
                      ))}
                    </div>
                    <div className="stack" style={{ marginTop: 10 }}>
                      {ritualSteps(bottle).map((step) => (
                        <div key={step.key} className="card" style={{ padding: 14 }}>
                          <div style={{ fontWeight: 600, fontSize: 15 }}>{step.emoji} {step.title}</div>
                          <p className="muted" style={{ margin: "4px 0 0", fontSize: 14, lineHeight: 1.45 }}>{step.say}</p>
                          {step.hunt && step.hunt.length > 0 && (
                            <div className="tags" style={{ marginTop: 8 }}>
                              {step.hunt.map((h) => (
                                <span key={h} className="tag">{h}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            <button className="btn block" style={{ marginTop: 16 }} disabled={session.currentStep + 1 >= bottles.length} onClick={next}>
              {session.currentStep + 1 >= bottles.length ? "Last pour" : "Next pour →"}
            </button>
            <button className="btn ghost block" style={{ marginTop: 10 }} disabled={bottles.length < 2} onClick={startQuiz}>
              🧠 Start live quiz
            </button>
          </>
        )}
      </main>
    </>
  );
}
