import { Link } from "react-router-dom";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "danger";
const cls = (v: Variant, block?: boolean, loading?: boolean) =>
  ["btn", v === "secondary" ? "secondary" : v === "danger" ? "danger" : "", block ? "block" : "", loading ? "loading" : ""].filter(Boolean).join(" ");

// One primary Button per screen. Use `to` for navigation, onClick for actions.
export default function Button({
  variant = "primary", block, loading, to, children, ...rest
}: { variant?: Variant; block?: boolean; loading?: boolean; to?: string; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  if (to) return <Link to={to} className={cls(variant, block)}>{children}</Link>;
  return <button type="button" {...rest} className={cls(variant, block, loading)} disabled={rest.disabled || loading} aria-busy={loading || undefined}>{children}</button>;
}
