import type { ReactNode } from "react";

export function MobileWrap({ children, label }: { children: ReactNode; label: string }) {
  return (
    <figure className="sb-phone" aria-label={label}>
      <div className="sb-phone__notch" aria-hidden="true" />
      <div className="sb-phone__screen">{children}</div>
    </figure>
  );
}
