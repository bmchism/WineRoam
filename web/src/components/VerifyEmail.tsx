import { useState } from "react";
import Field from "../design/ui/Field";
import { requestEmailCodeApi, verifyEmailCodeApi } from "../lib/api";
import { setEmailToken } from "../lib/identity";

// Proves the visitor owns the email before their past tastings are shown.
// No password: we email a 6-digit code that works once for 10 minutes.
export default function VerifyEmail({ email, onVerified }: { email: string; onVerified: () => void }) {
  const [step, setStep] = useState<"idle" | "sent">("idle");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setBusy(true); setErr("");
    try {
      await requestEmailCodeApi(email);
      setStep("sent");
    } catch (e) {
      setErr((e as Error).message || "Could not send the code. Try again shortly.");
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (!/^\d{6}$/.test(code.trim())) return setErr("Enter the 6-digit code from your email.");
    setBusy(true); setErr("");
    try {
      setEmailToken(email, await verifyEmailCodeApi(email, code.trim()));
      onVerified();
    } catch (e) {
      setErr((e as Error).message || "That code didn't work. Request a new one.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card stack">
      {step === "idle" ? (
        <>
          <div className="field-hint">To show tastings saved under {email}, we email you a 6-digit code. No password.</div>
          {err && <div className="field-error" role="alert">{err}</div>}
          <button className="btn block" onClick={send} disabled={busy}>{busy ? "Sending…" : "Email me a code"}</button>
        </>
      ) : (
        <>
          <Field
            label="6-digit code" hint={`Sent to ${email}. It expires in 10 minutes.`}
            inputMode="numeric" autoComplete="one-time-code" maxLength={6}
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => e.key === "Enter" && verify()} error={err}
          />
          <button className="btn block" onClick={verify} disabled={busy}>{busy ? "Checking…" : "Show my tastings"}</button>
          <button className="linklike" onClick={send} disabled={busy}>Send a new code</button>
        </>
      )}
    </div>
  );
}
