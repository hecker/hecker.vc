"use client";

import EntityLink from "components/entity-link";
import { useEffect, useRef, useState } from "react";

/* Room the drawing needs above the name, otherwise it opens below. */
const DRAWING_SPACE = 120;

/* A kit entry for something I don't own. At rest it is a normal entry. On
   hover, keyboard focus or tap the front of a Mac Studio shows up and turns
   into a sad face (styles: .t-wish in global.css). On touch the first tap
   shows it and the second one opens the link. */
export default function WishEntry({
  name,
  href,
  logo,
  note,
}: {
  name: string;
  href: string;
  logo: string;
  note: string;
}) {
  const entryRef = useRef<HTMLSpanElement>(null);
  const pointerType = useRef("");
  const [open, setOpen] = useState(false);
  const [below, setBelow] = useState(false);

  const show = () => {
    const top = entryRef.current?.getBoundingClientRect().top ?? 0;
    setBelow(top < DRAWING_SPACE);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!entryRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <span
      ref={entryRef}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") show();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "touch") setOpen(false);
      }}
      onPointerDown={(event) => {
        pointerType.current = event.pointerType;
      }}
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) show();
      }}
      onBlur={() => setOpen(false)}
      onClick={(event) => {
        const touched = pointerType.current === "touch";
        // Enter fires a click without a pointerdown: don't reuse the last one.
        pointerType.current = "";
        if (!touched) return;
        if (!open) {
          event.preventDefault();
          show();
        } else {
          setOpen(false);
        }
      }}
    >
      <span className="relative">
        <EntityLink href={href} logo={logo} aria-describedby="wish-note">
          {name}
        </EntityLink>
        <SadMacStudio open={open} below={below} />
      </span>
      , {note}
      <span id="wish-note" className="sr-only">
        {" "}
        (I wish… I don't own this one, it is on my wish list.)
      </span>
    </span>
  );
}

/* Everything is drawn in its final place. The CSS moves the two ports and
   the card slot back to where they sit on the real machine. */
function SadMacStudio({ open, below }: { open: boolean; below: boolean }) {
  return (
    <svg
      className="t-wish"
      data-open={open || undefined}
      data-below={below || undefined}
      width="220"
      height="106"
      viewBox="0 0 220 106"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="wish-front" x2="0" y2="1">
          <stop stopColor="#e6e7e9" />
          <stop offset="1" stopColor="#c8c9cc" />
        </linearGradient>
        <linearGradient id="wish-edges">
          <stop stopColor="#77797d" stopOpacity="0.55" />
          <stop offset="0.025" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="0.07" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.93" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.975" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#77797d" stopOpacity="0.55" />
        </linearGradient>
        <pattern
          id="wish-vents"
          width="3"
          height="3"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="0.8" cy="0.8" r="0.65" fill="#3c3d40" />
          <circle cx="2.3" cy="2.3" r="0.65" fill="#3c3d40" />
        </pattern>
      </defs>

      <path d="M14 96H206L192 105H28Z" fill="#a3a5a8" />
      <path d="M14 96H206L192 105H28Z" fill="url(#wish-vents)" />
      <rect width="220" height="97" rx="4" fill="url(#wish-front)" />
      <rect width="220" height="97" rx="4" fill="url(#wish-edges)" />
      <circle className="t-wish-light" cx="183" cy="79" r="1.7" fill="#fff" />

      <g stroke="#1f2023" strokeLinecap="round" strokeLinejoin="round">
        <g className="t-wish-eye">
          <path d="M46 32V41" strokeWidth="5" />
        </g>
        <g className="t-wish-eye is-right">
          <path d="M74 32V41" strokeWidth="5" />
        </g>
        <path
          className="t-wish-mouth"
          d="M45 69Q60 55 75 69"
          strokeWidth="3.2"
          vectorEffect="non-scaling-stroke"
        />
        <g
          className="t-wish-ink"
          transform="translate(109 58) rotate(-5)"
          strokeWidth="2.2"
        >
          <path pathLength="1" d="M0-13C-.5-8-1-3 .5-.5C1.5 1 3.5 0 5-2.5" />
          <path pathLength="1" d="M.8-19.5L1-19" />
          <path
            pathLength="1"
            d="M13-13C12-7 12.5 0 16 0C19.5 0 21-5 21.5-11C21.3-5 22 0 25.5 0C29.5 0 31.5-6 30.5-13"
          />
          <path
            pathLength="1"
            d="M38-12.5C37.5-8 37-3 38.5-.5C39.5 1 41.5 0 43-2.5"
          />
          <path pathLength="1" d="M38.8-19.5L39-19" />
          <path
            pathLength="1"
            d="M54-11.5C51-14 46.5-12.5 47.5-9.5C48.5-6.5 54.5-6.5 54-2.8C53.5 1 48 1 45.5-1.5"
          />
          <path
            pathLength="1"
            d="M61-24C60.5-16 60-8 60 0C60.5-6 63-12.5 67-12.5C71-12.5 69.5-5 70-1.5C70.3 .5 72 .5 73.5-1"
          />
          <path pathLength="1" d="M79.5-.6L79.7-.4" />
          <path pathLength="1" d="M86-.8L86.2-.6" />
          <path pathLength="1" d="M92.5-.4L92.7-.2" />
        </g>
      </g>

      <path
        className="t-wish-tear"
        d="M81 47C83.2 50.5 84.2 52.3 84.2 54A3.2 3.2 0 0 1 77.8 54C77.8 52.3 78.8 50.5 81 47Z"
        fill="#5fb0ea"
        stroke="#2f7fb8"
        strokeWidth="0.8"
      />
    </svg>
  );
}
