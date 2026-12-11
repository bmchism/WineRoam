import { useState } from "react";
import { doSignUp, doConfirm, doSignIn, doConfirmTotp, doForgotPassword, doConfirmReset, useAuth } from "../lib/auth";

// Mirrors the user pool's password policy so the form can say so before Cognito does.
const PASSWORD_RULES = "At least 10 characters, with an upper case letter, a lower case letter and a number.";
const passwordOk = (p: string) => p.length >= 10 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /[0-9]/.test(p);

type Mode = "signin" | "signup" | "confirm" | "forgot" | "reset" | "mfa";

// Email/password auth with email-code confirmation + password reset (Cognito).
export default function AuthForm({ onDone }: { onDone?: () => void }) {
  const { refresh, configured } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  if (!configured) {
    return (
      <div className="card">
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>
          Accounts aren't configured in this build. Add Cognito env values and redeploy to enable sign-in.
        </p>
      </div>
    );
  }

  const go = async (fn: () => Promise<void>, after?: () => void) => {
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      await fn();
      after?.();
    } catch (e) {
      setErr((e as Error).message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    switch (mode) {
      case "signup":
        return go(() => doSignUp(email, password, name || email.split("@")[0]), () => setMode("confirm"));
      case "confirm":
        return go(async () => { await doConfirm(email, code); await doSignIn(email, password); }, async () => { await refresh(); onDone?.(); });
      case "forgot":
        return go(() => doForgotPassword(email), () => { setMsg(`Code sent to ${email}.`); setMode("reset"); });
      case "reset":
        if (!code.trim()) return setErr("Enter the 6-digit code from your email in the first box.");
        if (!passwordOk(password)) return setErr(`Choose a stronger password. ${PASSWORD_RULES}`);
        return go(() => doConfirmReset(email, code.trim(), password), () => { setMsg("Password reset — sign in with your new password."); setMode("signin"); setPassword(""); setCode(""); });
      case "mfa":
        return go(() => doConfirmTotp(code), async () => { await refresh(); onDone?.(); });
      default:
        // Sign-in may return an MFA challenge; route to the code prompt instead
        // of finishing immediately.
        return go(async () => {
          const { mfa } = await doSignIn(email, password);
          if (mfa) {
            setMode("mfa");
            setCode("");
          } else {
            await refresh();
            onDone?.();
          }
        });
    }
  };

  const cta =
    mode === "signup" ? "Create account" :
    mode === "confirm" ? "Confirm" :
    mode === "forgot" ? "Send reset code" :
    mode === "reset" ? "Set new password" :
    mode === "mfa" ? "Verify code" : "Sign in";

  const showEmail = mode === "signin" || mode === "signup" || mode === "forgot";
  const showPassword = mode === "signin" || mode === "signup" || mode === "reset";
  const showCode = mode === "confirm" || mode === "reset" || mode === "mfa";

  return (
    <div className="card stack">
      {mode === "signup" && <input className="field" placeholder="Display name" value={name} onChange={(e) => setName(e.target.value)} />}
      {showEmail && (
        <div>
          <label className="label" htmlFor="auth-email">Email</label>
          <input id="auth-email" className="field" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      )}
      {(mode === "confirm" || mode === "reset" || mode === "mfa") && (
        <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>
          {mode === "confirm" ? `We emailed a code to ${email}. Enter it to finish.` :
           mode === "mfa" ? "Enter the 6-digit code from your authenticator app." :
           `We emailed a code to ${email}. Enter it, then make up a new password.`}
        </p>
      )}
      {showCode && (
        <div>
          <label className="label" htmlFor="auth-code">{mode === "mfa" ? "Authenticator code" : "Code from your email"}</label>
          <input id="auth-code" className="field" inputMode="numeric" autoComplete="one-time-code" placeholder="6 digits" value={code} onChange={(e) => setCode(e.target.value)} />
        </div>
      )}
      {showPassword && (
        <div>
          <label className="label" htmlFor="auth-password">{mode === "reset" ? "New password" : "Password"}</label>
          <input id="auth-password" className="field" type="password" aria-describedby={mode === "reset" ? "auth-password-rules" : undefined}
            autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
          {mode === "reset" && <div id="auth-password-rules" className="field-hint">{PASSWORD_RULES}</div>}
        </div>
      )}

      {err && <div className="field-error" role="alert">{err}</div>}
      {msg && <div className="muted" style={{ fontSize: 13 }}>{msg}</div>}

      <button className="btn block" disabled={busy} onClick={submit}>{busy ? "…" : cta}</button>

      {mode === "mfa" && <button className="linklike" onClick={() => { setErr(""); setCode(""); setMode("signin"); }}>← Back to sign in</button>}

      {mode === "signin" && (
        <>
          <button className="linklike" onClick={() => { setErr(""); setMsg(""); setMode("forgot"); }}>Forgot password?</button>
        </>
      )}
      {mode === "signup" && <button className="linklike" onClick={() => { setErr(""); setMode("signin"); }}>Have an account? Sign in</button>}
      {(mode === "forgot" || mode === "reset") && <button className="linklike" onClick={() => { setErr(""); setMode("signin"); }}>← Back to sign in</button>}
    </div>
  );
}
