import type { ReactNode } from "react";
import { SectionChip } from "./SectionChip";

type Props = {
  chip: string;
  title: ReactNode;
  lead?: string;
  id?: string;
};

export function SectionHeading({ chip, title, lead, id }: Props) {
  return (
    <header className="sb-section-heading">
      <SectionChip>{chip}</SectionChip>
      <h2 id={id} className="sb-display sb-display--m">
        {title}
      </h2>
      {lead ? <p className="sb-body sb-section-heading__lead">{lead}</p> : null}
    </header>
  );
}
