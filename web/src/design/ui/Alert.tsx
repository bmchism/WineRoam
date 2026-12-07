import type { ReactNode } from "react";

const ICON = { info: "i", success: "✓", warning: "!", error: "×" } as const;

export default function Alert({ tone = "info", children }: { tone?: keyof typeof ICON; children: ReactNode }) {
  return (
    <div className={`alert ${tone === "info" ? "" : tone}`.trim()} role={tone === "error" ? "alert" : "status"}>
      <span className="alert-icon" aria-hidden>{ICON[tone]}</span>
      <div>{children}</div>
    </div>
  );
}
