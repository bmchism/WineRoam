import { useEffect, useRef, type ReactNode } from "react";

// Accessible dialog: Esc closes, focus moves in and returns to the opener.
export default function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); prev?.focus(); };
  }, [onClose]);
  return (
    <div className="onb-overlay" onClick={onClose}>
      <div ref={ref} className="onb-card" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <h2 className="onb-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}
