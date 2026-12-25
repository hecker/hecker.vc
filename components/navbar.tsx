"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";

const navItems = [
  { path: "/", name: "Home" },
  { path: "/about", name: "About" },
  { path: "/blog", name: "Blog" },
  { path: "/kit", name: "Kit" },
  { path: "/links", name: "Links" },
];

type Pill = { x: number; y: number; width: number; height: number };

export default function Navbar() {
  const pathname = usePathname() || "/";
  // The pill and the active color move on pointer down, not when the route
  // has committed, so the nav answers before the next page has rendered.
  // `from` ties the guess to the page it was made on: once the pathname
  // changes (or the navigation is abandoned elsewhere) it no longer applies.
  const [pending, setPending] = useState<{ path: string; from: string }>();
  // Blog posts count as part of /blog.
  const current = pathname.startsWith("/blog/") ? "/blog" : pathname;
  const active = pending && pending.from === pathname ? pending.path : current;

  const listRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<Pill | null>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const updatePill = () => {
      const el = list.querySelector<HTMLElement>(`[data-path="${active}"]`);
      setPill(
        el
          ? {
              x: el.offsetLeft,
              y: el.offsetTop,
              width: el.offsetWidth,
              height: el.offsetHeight,
            }
          : null,
      );
    };

    updatePill();
    // Reposition when the layout flips between row (mobile) and column (md+)
    window.addEventListener("resize", updatePill);
    return () => window.removeEventListener("resize", updatePill);
  }, [active]);

  return (
    <aside className="print:hidden md:w-[150px] md:flex-shrink-0 -mx-6 md:mx-0 md:px-0 text-sm">
      <div className="lg:sticky lg:top-20">
        <nav
          className="flex overflow-hidden flex-row md:flex-col items-start relative px-3.5 md:px-0 pb-0 fade md:overflow-auto scroll-pr-6 md:relative"
          id="nav"
        >
          <div
            ref={listRef}
            className="relative flex flex-row md:flex-col gap-0.5 pr-10 mb-section mt-2 md:mt-0"
          >
            {pill && (
              <div
                aria-hidden="true"
                className="absolute left-0 top-0 bg-neutral-100 dark:bg-white/[0.07] rounded-md z-[-1] transition-[transform,width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
                style={{
                  transform: `translate(${pill.x}px, ${pill.y}px)`,
                  width: pill.width,
                  height: pill.height,
                }}
              />
            )}
            {navItems.map(({ path, name }) => {
              const isActive = path === active;
              return (
                <Link
                  key={path}
                  href={path}
                  // Small static routes: prefetch them fully up front
                  // so every click renders from the client cache.
                  prefetch={true}
                  aria-current={
                    path === pathname
                      ? "page"
                      : path === current
                        ? "true"
                        : undefined
                  }
                  onPointerDown={(e) => {
                    if (e.button === 0 && !e.metaKey && !e.ctrlKey) {
                      setPending({ path, from: pathname });
                    }
                  }}
                  className={clsx(
                    "group flex self-start focus-visible:outline-hidden",
                    isActive
                      ? "text-neutral-950 dark:text-neutral-50"
                      : "text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200 focus-visible:text-neutral-900 dark:focus-visible:text-neutral-200",
                  )}
                >
                  <span
                    data-path={path}
                    className={clsx(
                      "relative py-1 px-[10px] rounded-md group-focus-visible:bg-neutral-100 dark:group-focus-visible:bg-white/[0.07]",
                      // Invisible bleed grows the touch target to 44px in the
                      // mobile row layout. On the span, not the link: a
                      // positioned link would become the span's offsetParent
                      // and break the pill.
                      "max-md:after:absolute max-md:after:inset-x-0 max-md:after:-inset-y-[8px]",
                      // Static pill on the server-rendered HTML; the measured
                      // floating pill replaces it in the same commit it
                      // appears, so refreshes don't flicker.
                      isActive &&
                        !pill &&
                        "bg-neutral-100 dark:bg-white/[0.07]",
                    )}
                  >
                    {name}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </aside>
  );
}
