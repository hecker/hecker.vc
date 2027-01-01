"use client";

import Image from "next/image";
import Link from "next/link";
import { type ComponentProps, useEffect, useRef } from "react";
import { conceal, reveal } from "lib/line-shift";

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
   focus. The logo never takes part in the layout: the name and the text
   after it on the same line slide aside (lib/line-shift.ts), so no line can
   break differently. */
export default function EntityLink({
  logo,
  shape = "rounded",
  children,
  className,
  href,
  ...linkProps
}: EntityLinkProps) {
  const logoRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const entity = logoRef.current?.parentElement;
    return () => {
      if (entity) conceal(entity);
    };
  }, []);

  const entityClassName = className ? `t-entity ${className}` : "t-entity";
  const handlers = logo && {
    onPointerEnter: (event: React.PointerEvent<HTMLElement>) => {
      // Not while the pointer is dragging a selection.
      if (event.pointerType !== "touch" && !event.buttons) {
        reveal(event.currentTarget);
      }
    },
    onPointerLeave: (event: React.PointerEvent<HTMLElement>) => {
      if (!event.currentTarget.matches(":focus-visible")) {
        conceal(event.currentTarget);
      }
    },
    onFocus: (event: React.FocusEvent<HTMLElement>) => {
      if (event.currentTarget.matches(":focus-visible")) {
        reveal(event.currentTarget);
      }
    },
    onBlur: (event: React.FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.matches(":hover")) conceal(event.currentTarget);
    },
  };
  const content = logo ? (
    <>
      <span
        ref={logoRef}
        className={`t-entity-logo${shape === "circle" ? " is-circle" : ""}`}
        aria-hidden="true"
      >
        <span className="t-entity-clip">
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
      </span>
      {children}
    </>
  ) : (
    children
  );

  if (!href) {
    return (
      <span {...handlers} className={entityClassName}>
        {content}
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
      {...handlers}
      className={entityClassName}
    >
      {content}
    </Link>
  );
}
