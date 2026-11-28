import type { ReactNode } from "react";

export function SectionChip({ children }: { children: ReactNode }) {
  return <span className="sb-chip">{children}</span>;
}
