import { useState } from "react";
import { getIdentity, setIdentity, isEmail, type Identity } from "../lib/identity";

// Name + email capture. No account, no password: the email just lets us bring
// up this person's past tastings when they come back.
export default function IdentityForm({
  cta = "Continue",
  askName = true,
  initialName = "",
  onSaved,
}: {
  cta?: string;
  askName?: boolean;
  initialName?: string;
  onSaved: (i: Identity) => void;
}) {
  const prev = getIdentity();
  const [name, setName] = useState(prev?.name || initialName);
  const [email, setEmail] = useState(prev?.email || "");
  const [err, setErr] = useState("");

  const submit = () => {
    if (askName && !name.trim()) return setErr("Add a name the table will see.");
    if (!isEmail(email)) return setErr("Enter a valid email so we can find your past tastings.");
    setErr("");
    onSaved(setIdentity({ email, name: name.trim() }));
  };

  return (
    <div className="card stack">
      {askName && (
        <input
          className="field"
          placeholder="Your name (shown to the table)"
          maxLength={40}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      )}
      <input
        className="field"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="Your email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
      />
      <div className="muted" style={{ fontSize: 12.5 }}>
        No account or password. Your email is only used to bring up your past tastings when you
        come back. We store nothing else about you.
      </div>
      {err && <div style={{ color: "#b23b2c", fontSize: 13.5 }}>{err}</div>}
      <button className="btn block" onClick={submit}>{cta}</button>
    </div>
  );
}
