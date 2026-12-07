import { useState } from "react";

const COLORS = ["var(--primary)", "var(--accent-1)", "var(--accent-2)", "var(--white)", "var(--ink)"];

export default function Confetti({ count = 70 }: { count?: number }) {
  const [bits] = useState(() => Array.from({ length: count }, (_, i) => ({
    left: Math.random() * 100, d: 2.4 + Math.random() * 2.2, delay: Math.random() * 0.9,
    dx: (Math.random() - 0.5) * 260, r: 360 + Math.random() * 720, c: COLORS[i % COLORS.length], w: 7 + Math.random() * 7,
  })));
  return (
    <div className="confetti" aria-hidden>
      {bits.map((b, i) => (
        <i key={i} style={{ left: `${b.left}%`, background: b.c, width: b.w, ["--d" as string]: `${b.d}s`, ["--delay" as string]: `${b.delay}s`, ["--dx" as string]: `${b.dx}px`, ["--r" as string]: `${b.r}deg` }} />
      ))}
    </div>
  );
}
