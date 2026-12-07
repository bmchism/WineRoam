import { Link } from "react-router-dom";
import { SPIRIT } from "../../lib/spirit";

export function Badge() {
  return (
    <span className="wordmark-badge" aria-hidden>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 4h14l-1.6 9.2a5.4 5.4 0 0 1-10.8 0Z" />
        <path d="M12 17v4M8.5 21h7" />
      </svg>
    </span>
  );
}

export default function Wordmark({ to = "/", className = "" }: { to?: string; className?: string }) {
  return (
    <Link to={to} className={`wordmark ${className}`.trim()} aria-label={`${SPIRIT.name} Roam home`}>
      <Badge />
      <span className="wordmark-text">{SPIRIT.name}<b>Roam</b></span>
    </Link>
  );
}
