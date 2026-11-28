import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Tone = "blue" | "ghost";

type CommonProps = {
  tone?: Tone;
  small?: boolean;
  block?: boolean;
  children: ReactNode;
};

function classes({ tone = "blue", small, block }: Omit<CommonProps, "children">): string {
  return [
    "sb-button",
    tone === "ghost" ? "sb-button--ghost" : "",
    small ? "sb-button--small" : "",
    block ? "sb-button--block" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export function BlueButton({ tone, small, block, children, ...rest }: CommonProps & ComponentProps<"button">) {
  return (
    <button type="button" {...rest} className={classes({ tone, small, block })}>
      {children}
    </button>
  );
}

export function BlueLink({ tone, small, block, children, ...rest }: CommonProps & ComponentProps<typeof Link>) {
  return (
    <Link {...rest} className={classes({ tone, small, block })}>
      {children}
    </Link>
  );
}
