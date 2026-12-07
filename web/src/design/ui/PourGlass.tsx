// Landing hero art: a tumbler that fills up, flat riso colours.
export default function PourGlass({ fill = 0.62 }: { fill?: number }) {
  const to = Math.round(40 + 260 * (1 - fill)) - 40;
  return (
    <svg className="pour-glass" viewBox="0 0 240 340" role="img" aria-label="A glass filling up" style={{ ["--from" as string]: "270px", ["--to" as string]: `${to}px` }}>
      <defs><clipPath id="pg-clip"><path d="M30 30h180l-18 238a22 22 0 0 1-22 20H70a22 22 0 0 1-22-20Z" /></clipPath></defs>
      <path d="M30 30h180l-18 238a22 22 0 0 1-22 20H70a22 22 0 0 1-22-20Z" fill="var(--surface)" />
      <g clipPath="url(#pg-clip)">
        <g className="pg-liquid">
          <rect x="0" y="40" width="240" height="320" fill="var(--accent-2)" />
          <path className="pg-wave" d="M-120 44q30-14 60 0t60 0 60 0 60 0 60 0 60 0v320h-360Z" fill="var(--primary)" />
        </g>
      </g>
      <path d="M30 30h180l-18 238a22 22 0 0 1-22 20H70a22 22 0 0 1-22-20Z" fill="none" stroke="var(--edge)" strokeWidth="7" strokeLinejoin="round" />
      <path d="M64 56l9 190" stroke="var(--white)" strokeOpacity=".8" strokeWidth="9" strokeLinecap="round" />
    </svg>
  );
}
