import { Link } from "react-router-dom";
import type { CSSProperties, ReactNode } from "react";

// One bottle in the catalog grid: tinted stage for the bottle art, details below.
export default function CatalogCard({ to, accent, art, style, name, meta, badge, tags = [] }: {
  to: string;
  accent: string;
  art: ReactNode;
  style: string;
  name: string;
  meta: string;
  badge?: { icon: string; label: string };
  tags?: string[];
}) {
  return (
    <Link to={to} className="card tap cat-card" style={{ "--bottle": accent } as CSSProperties}>
      <div className="cat-stage">
        {art}
        <span className="cat-style">{style}</span>
        {badge && <span className="cat-badge" role="img" aria-label={badge.label} title={badge.label}>{badge.icon}</span>}
      </div>
      <div className="cat-body">
        <h3>{name}</h3>
        <p>{meta}</p>
        {tags.length > 0 && <div className="cat-tags">{tags.slice(0, 3).map((t) => <span key={t}>{t}</span>)}</div>}
      </div>
    </Link>
  );
}
