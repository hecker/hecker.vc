"use client";

import clsx from "clsx";
import EntityLink from "components/entity-link";
import { BUT_SOON, I_WISH, type Ink } from "components/wish-ink";
import { type RefObject, useEffect, useRef, useState } from "react";

/* Room the drawing needs above the name, otherwise it opens below. */
const DRAWING_SPACE = 96;

/* A kit entry for something I don't own. At rest it is a normal entry. On
   hover, keyboard focus or tap a Mac Studio pops up from behind its name and
   plays a tiny story, sad then hopeful (styles: .t-wish in global.css). On
   touch the first tap shows it and the second one opens the link. */
export default function WishEntry({
  name,
  href,
  note,
}: {
  name: string;
  href: string;
  note: string;
}) {
  const entryRef = useRef<HTMLSpanElement>(null);
  const pointerType = useRef("");
  const leftWindow = useRef(false);
  const gazeRef = useRef<SVGGElement>(null);
  const [open, setOpen] = useState(false);
  // Counts the openings. As the drawing's key it restarts the story each time.
  const [visit, setVisit] = useState(0);
  const [below, setBelow] = useState(false);

  const show = () => {
    const top = entryRef.current?.getBoundingClientRect().top ?? 0;
    setBelow(top < DRAWING_SPACE);
    setVisit((count) => count + 1);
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
      onPointerMove={(event) => {
        // The eyes follow the pointer a little.
        const gaze = gazeRef.current;
        if (!gaze || event.pointerType === "touch") return;
        const { left, width } = gaze.getBoundingClientRect();
        const offset = (event.clientX - left - width / 2) / 50;
        const x = Math.max(-2, Math.min(2.5, offset));
        gaze.style.transform = `translate(${x.toFixed(1)}px, 0.6px)`;
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "touch") setOpen(false);
      }}
      onPointerDown={(event) => {
        pointerType.current = event.pointerType;
      }}
      onFocus={(event) => {
        // Coming back to the tab focuses the link again: not a reason to show.
        const returning = leftWindow.current;
        leftWindow.current = false;
        if (!returning && event.target.matches(":focus-visible")) show();
      }}
      onBlur={(event) => {
        leftWindow.current = document.activeElement === event.target;
        setOpen(false);
      }}
      onClick={(event) => {
        const touched = pointerType.current === "touch";
        // Enter fires a click without a pointerdown: don't reuse the last one.
        pointerType.current = "";
        if (touched && !open) {
          event.preventDefault();
          show();
        } else {
          setOpen(false);
        }
      }}
    >
      <span className="relative">
        <EntityLink href={href} aria-describedby="wish-note">
          {name}
        </EntityLink>
        {visit > 0 && (
          <WishfulMacStudio
            key={visit}
            open={open}
            below={below}
            gazeRef={gazeRef}
          />
        )}
      </span>
      , {note}
      <span id="wish-note" className="sr-only">
        {" "}
        (I wish… but soon.... I don't own this one yet, it is on my wish list.)
      </span>
    </span>
  );
}

/* The front of a Mac Studio. Everything is drawn in its final, hopeful pose;
   the keyframes start from the real machine, with the ports and the card slot
   where Apple put them. Nested groups each carry one kind of movement. */
function WishfulMacStudio({
  open,
  below,
  gazeRef,
}: {
  open: boolean;
  below: boolean;
  gazeRef: RefObject<SVGGElement | null>;
}) {
  return (
    <span
      className="t-wish"
      data-open={open || undefined}
      data-below={below || undefined}
      aria-hidden="true"
    >
      <svg width="170" height="83" viewBox="0 0 184 90" fill="none">
        <defs>
          <linearGradient id="wish-front" x2="0" y2="1">
            <stop stopColor="var(--wish-metal-1)" />
            <stop offset="0.55" stopColor="var(--wish-metal-2)" />
            <stop offset="1" stopColor="var(--wish-metal-3)" />
          </linearGradient>
          <linearGradient id="wish-edges">
            <stop offset="0" stopColor="#4c4e52" stopOpacity="0.6" />
            <stop offset="0.012" stopColor="#6a6c70" stopOpacity="0.35" />
            <stop offset="0.03" stopColor="#fff" stopOpacity="0.7" />
            <stop offset="0.055" stopColor="#fff" stopOpacity="0.25" />
            <stop offset="0.085" stopColor="#5a5c60" stopOpacity="0.14" />
            <stop offset="0.16" stopColor="#5a5c60" stopOpacity="0" />
            <stop offset="0.84" stopColor="#5a5c60" stopOpacity="0" />
            <stop offset="0.915" stopColor="#5a5c60" stopOpacity="0.14" />
            <stop offset="0.945" stopColor="#fff" stopOpacity="0.25" />
            <stop offset="0.97" stopColor="#fff" stopOpacity="0.7" />
            <stop offset="0.988" stopColor="#6a6c70" stopOpacity="0.35" />
            <stop offset="1" stopColor="#4c4e52" stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="wish-shade" x2="0" y2="1">
            <stop offset="0.76" stopColor="#3a3c40" stopOpacity="0" />
            <stop offset="1" stopColor="#3a3c40" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="wish-foot">
            <stop stopColor="#6e7074" />
            <stop offset="0.5" stopColor="#b5b7ba" />
            <stop offset="1" stopColor="#6e7074" />
          </linearGradient>
          <pattern
            id="wish-vents"
            width="2.4"
            height="2.4"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="0.6" cy="0.6" r="0.55" fill="#2b2c2f" />
            <circle cx="1.8" cy="1.8" r="0.55" fill="#2b2c2f" />
          </pattern>
          <radialGradient id="wish-glow">
            <stop stopColor="#fff" stopOpacity="0.9" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g className="t-wish-rise">
          <g className="t-wish-mood">
            <g className="t-wish-weight">
              <path d="M19 80H165L155.5 89.5H28.5Z" fill="url(#wish-foot)" />
              <path d="M19 80H165L155.5 89.5H28.5Z" fill="url(#wish-vents)" />
              <path d="M19 81.5H165" stroke="#000" strokeOpacity="0.35" />
              {["front", "edges", "shade"].map((layer) => (
                <path
                  key={layer}
                  d="M3 0H181Q184 0 184 3V78Q184 81 181 81H3Q0 81 0 78V3Q0 0 3 0Z"
                  fill={`url(#wish-${layer})`}
                />
              ))}
              <path d="M2.5 0.5H181.5" stroke="#fff" strokeOpacity="0.75" />

              <g transform="translate(153.5 67)">
                <circle className="t-wish-glow" r="5" fill="url(#wish-glow)" />
                <circle className="t-wish-led" r="1.4" fill="#fff" />
              </g>

              <g ref={gazeRef} className="t-wish-gaze">
                <g transform="translate(31 31)">
                  <Eye />
                </g>
                <g transform="translate(53 31)">
                  <Eye right />
                </g>
              </g>
              <g transform="translate(42 53)">
                <path
                  className="t-wish-mouth"
                  d="M-12 3Q0-9 12 3"
                  stroke="#17181a"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
              <g transform="translate(57 39)">
                <path
                  className="t-wish-tear"
                  d="M0-4C1.5-1.6 2.4-.4 2.4 1A2.4 2.4 0 0 1-2.4 1C-2.4-.4-1.5-1.6 0-4Z"
                  fill="#58aee9"
                />
              </g>

              <g className="t-wish-line">
                <Handwriting id="wish-pen-1" ink={I_WISH} />
              </g>
              <g className="t-wish-line is-second">
                <Handwriting id="wish-pen-2" ink={BUT_SOON} />
              </g>
            </g>
          </g>
        </g>
      </svg>
    </span>
  );
}

function Eye({ right }: { right?: boolean }) {
  return (
    <g className={clsx("t-wish-eye", right && "is-right")}>
      <rect
        x="-2.3"
        y="-5.7"
        width="4.6"
        height="11.4"
        rx="2.3"
        fill="#17181a"
      />
      <circle className="t-wish-glint" cx="0.5" cy="-3" r="1" fill="#fff" />
    </g>
  );
}

function Handwriting({ id, ink }: { id: string; ink: Ink }) {
  return (
    <>
      <mask
        id={id}
        maskUnits="userSpaceOnUse"
        x="-60"
        y="-260"
        width="1160"
        height="320"
      >
        {ink.strokes.map(([path, start, duration]) => (
          <path
            key={path}
            className="t-wish-pen"
            pathLength="1"
            d={path}
            style={{
              animationDelay: `${start}ms`,
              animationDuration: `${duration}ms`,
            }}
          />
        ))}
      </mask>
      <path
        transform="scale(0.1)"
        mask={`url(#${id})`}
        d={ink.shape}
        fill="#1b1c1f"
      />
    </>
  );
}
