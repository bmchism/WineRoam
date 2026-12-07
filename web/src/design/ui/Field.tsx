import { useId, type InputHTMLAttributes } from "react";

// Visible label + optional hint and error, wired with aria-describedby.
export default function Field({
  label, hint, error, ...rest
}: { label: string; hint?: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const desc = [hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label className="lbl" htmlFor={id}>{label}</label>
      <input id={id} className="field" aria-describedby={desc} aria-invalid={error ? true : undefined} {...rest} />
      {hint && <div id={`${id}-h`} className="field-hint">{hint}</div>}
      {error && <div id={`${id}-e`} className="field-error" role="alert">{error}</div>}
    </div>
  );
}
