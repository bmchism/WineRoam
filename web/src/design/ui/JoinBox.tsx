import { useId, useState } from "react";
import { useNavigate } from "react-router-dom";

// Enter the 4-character code from the host's screen or QR.
export default function JoinBox() {
  const nav = useNavigate();
  const id = useId();
  const [code, setCode] = useState("");
  const go = () => { const c = code.trim().toUpperCase(); if (c) nav(`/join/${encodeURIComponent(c)}`); };
  return (
    <form className="joinbox" onSubmit={(e) => { e.preventDefault(); go(); }}>
      <label className="sr-only" htmlFor={id}>Join code</label>
      <input id={id} value={code} onChange={(e) => setCode(e.target.value.replace(/[^a-z0-9]/gi, "").slice(0, 8))}
        placeholder="Join code" autoCapitalize="characters" autoComplete="off" />
      <button className="btn" type="submit">Join</button>
    </form>
  );
}
