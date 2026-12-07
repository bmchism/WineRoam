import { useState } from "react";
import { fetchAuthSession } from "aws-amplify/auth";

const SPIRITS = [
  { id: "wine", label: "Wine", href: "https://wine.roamthrough.com", color: "var(--primary)" },
  { id: "gin", label: "Gin", href: "https://gin.roamthrough.com", color: "var(--ink)" },
  { id: "bourbon", label: "Bourbon", href: "https://bourbon.roamthrough.com", color: "var(--primary)" },
  { id: "tequila", label: "Tequila", href: "https://tequila.roamthrough.com", color: "var(--ink)" },
  { id: "scotch", label: "Scotch", href: "https://scotch.roamthrough.com", color: "var(--primary)" },
] as const;

interface SpiritsNavProps {
  currentApp?: string;
}

export function SpiritsNav({ currentApp }: SpiritsNavProps) {
  const [open, setOpen] = useState(false);
  const otherSpirits = SPIRITS.filter((s) => s.id !== currentApp);

  const handleNavClick = async (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    try {
      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();
      if (token) {
        window.location.href = `${href}?auth_token=${encodeURIComponent(token)}`;
      } else {
        window.location.href = href;
      }
    } catch {
      window.location.href = href;
    }
  };

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          fontSize: 20,
          padding: "4px 8px",
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}
        title="Other spirit apps"
      >
        🥃
      </button>

      {open && (
        <div
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            background: "var(--white)",
            border: "1px solid var(--line)",
            borderRadius: 6,
            minWidth: 180,
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            zIndex: 100,
            marginTop: 4,
          }}
        >
          {otherSpirits.map((s) => (
            <a
              key={s.id}
              href={s.href}
              onClick={(e) => handleNavClick(e, s.href)}
              style={{
                display: "block",
                padding: "10px 16px",
                textDecoration: "none",
                color: s.color,
                fontWeight: 500,
                fontSize: 14,
                borderBottom: "1px solid rgba(0,0,0,0.05)",
                transition: "background 0.15s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(0,0,0,0.04)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              {s.label}
            </a>
          ))}
        </div>
      )}

      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 99,
          }}
        />
      )}
    </div>
  );
}
