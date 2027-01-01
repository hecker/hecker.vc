import Image from "next/image";
import Link from "next/link";
import type { ComponentProps } from "react";

type EntityLinkProps = {
  /* Path under /public, e.g. "/logos/aniva.png", or an image/data URL.
     Without it the link has no hover reveal. */
  logo?: string;
  /* "circle" for people, "rounded" for company marks */
  shape?: "circle" | "rounded";
  /* Without href it renders a plain span: same hover reveal, not a link */
  href?: ComponentProps<typeof Link>["href"];
} & Omit<ComponentProps<typeof Link>, "href">;

/* Inline link that reveals the entity's logo/avatar on hover or keyboard
   focus (transitions.dev card-resize, inline variant — pure CSS). */
export default function EntityLink({
  logo,
  shape = "rounded",
  children,
  className,
  href,
  ...linkProps
}: EntityLinkProps) {
  const entityClassName = className ? `t-entity ${className}` : "t-entity";
  const logoSlot = logo && (
    <span
      className={`t-entity-logo${shape === "circle" ? " is-circle" : ""}`}
      aria-hidden="true"
    >
      {/* eager: lazy images inside the width-0 slot never load until first
          hover, so the reveal runs before the logo has arrived. Low
          priority: otherwise React preloads every logo in <head> ahead of
          the LCP image, though touch devices never reveal them. 32px
          intrinsic covers the ~17px slot at 1x (64px variant at 2x+). */}
      <Image
        src={logo}
        alt=""
        width={32}
        height={32}
        loading="eager"
        fetchPriority="low"
        unoptimized={!logo.startsWith("/")}
        draggable={false}
      />
    </span>
  );

  if (!href) {
    return (
      <span className={entityClassName}>
        {logoSlot}
        {children}
      </span>
    );
  }

  const external = typeof href === "string" && href.startsWith("http");
  return (
    <Link
      href={href}
      {...(external
        ? { target: "_blank", rel: "noopener noreferrer" }
        : undefined)}
      {...linkProps}
      className={entityClassName}
    >
      {logoSlot}
      {children}
    </Link>
  );
}
