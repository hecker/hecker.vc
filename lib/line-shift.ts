/* Slides the rest of a text line aside to make room for a logo
   (components/entity-link.tsx), without a new layout. While a logo shows, the
   texts on its line are split at the line's end and that part sits in a
   relatively positioned span. At rest the text is untouched. */

/* Width of logo plus gap in em, rounded up (--entity-slot in global.css). */
const SLOT = 1.4;
/* Longer than --entity-dur-out. */
const SETTLED = 250;

type Split = { text: Text; span: HTMLSpanElement };

/* One logo shows at a time, so shifts on a shared line never add up. */
let shown: { entity: HTMLElement; spans: HTMLSpanElement[] } | undefined;
let splits: Split[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;

export function reveal(entity: HTMLElement) {
  if (shown?.entity === entity) return;
  if (shown) conceal(shown.entity);
  clearTimeout(timer);

  let spans: HTMLSpanElement[] = [];
  // List rows never wrap: there the slot grows in the layout (global.css).
  if (!entity.classList.contains("t-entity-list")) {
    const logo = entity.querySelector(".t-entity-logo")!;
    const block = entity.closest<HTMLElement>("p, li") ?? entity;
    const line = lineAfter(logo, block);

    const slot = parseFloat(getComputedStyle(entity).fontSize) * SLOT;
    const aside = line.right + slot > document.documentElement.clientWidth;
    entity.toggleAttribute("data-aside", aside);
    if (aside) {
      // No room to slide: the logo fades in beside the text column instead.
      const column = block.closest("ul, ol") ?? block;
      const x = column.getBoundingClientRect().left - slot;
      if (x < 0) return settle();
      const from = logo.getBoundingClientRect().left;
      entity.style.setProperty("--entity-x", `${x - from}px`);
    } else {
      spans = line.parts.map(({ text, end }) => splitOff(text, end));
      // Commit the start position, or new spans would jump.
      for (const span of spans) void getComputedStyle(span).left;
    }
  }

  shown = { entity, spans };
  entity.setAttribute("data-shown", "");
  for (const span of spans) span.setAttribute("data-shifted", "");
  // The line may hold other words afterwards.
  window.addEventListener("resize", reset);
  document.fonts.addEventListener("loadingdone", reset);
}

export function conceal(entity: HTMLElement) {
  if (shown?.entity !== entity) return;
  entity.removeAttribute("data-shown");
  for (const span of shown.spans) span.removeAttribute("data-shifted");
  shown = undefined;
  settle();
}

function settle() {
  clearTimeout(timer);
  timer = setTimeout(reset, SETTLED);
}

function reset() {
  if (shown) conceal(shown.entity);
  clearTimeout(timer);
  for (const split of splits) join(split);
  splits = [];
  for (const entity of document.querySelectorAll("[data-aside]")) {
    entity.removeAttribute("data-aside");
  }
  window.removeEventListener("resize", reset);
  document.fonts.removeEventListener("loadingdone", reset);
}

/* The texts behind the logo that are on its line, each with the offset where
   the line ends, and the line's right edge at rest. */
function lineAfter(logo: Element, block: HTMLElement) {
  const { bottom } = logo.getBoundingClientRect();
  const parts: { text: Text; end: number }[] = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  let right = 0;
  walker.currentNode = logo;
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    const parent = text.parentElement!;
    // It may still be sliding back from the previous logo.
    const offset = parent.matches(".t-shift")
      ? parseFloat(getComputedStyle(parent).left)
      : 0;
    let end = 0;
    for (; end < text.length; end++) {
      range.setStart(text, end);
      range.setEnd(text, end + 1);
      // The space at a line break can have no box.
      const rect = range.getClientRects()[0];
      if (!rect) continue;
      if (rect.top >= bottom) break;
      right = Math.max(right, rect.right - offset);
    }
    if (end > 0) parts.push({ text, end });
    if (end < text.length) break;
  }
  return { parts, right };
}

/* Moves the start of a text into a span. The text node itself stays where it
   is, because React owns it. */
function splitOff(text: Text, end: number) {
  const parent = text.parentElement!;
  if (parent.matches(".t-shift")) return parent as HTMLSpanElement;

  const span = document.createElement("span");
  span.className = "t-shift";
  const start = document.createTextNode(text.data.slice(0, end));
  span.append(start);
  keepSelection(
    () => {
      text.before(span);
      text.deleteData(0, end);
    },
    (node, offset) =>
      node !== text
        ? undefined
        : offset <= end
          ? [start, offset]
          : [text, offset - end],
  );
  splits.push({ text, span });
  return span;
}

function join({ text, span }: Split) {
  const start = span.firstChild as Text;
  const { length } = start;
  keepSelection(
    () => {
      text.insertData(0, start.data);
      span.remove();
    },
    (node, offset) =>
      node === start
        ? [text, offset]
        : node === text
          ? [text, offset + length]
          : undefined,
  );
}

/* Runs a change and puts the selection's ends back on the same characters. */
function keepSelection(
  change: () => void,
  move: (node: Node | null, offset: number) => [Node, number] | undefined,
) {
  const selection = getSelection();
  const anchor =
    selection && move(selection.anchorNode, selection.anchorOffset);
  const focus = selection && move(selection.focusNode, selection.focusOffset);
  change();
  if (!selection?.anchorNode || !selection.focusNode || !(anchor || focus)) {
    return;
  }
  selection.setBaseAndExtent(
    ...(anchor ?? ([selection.anchorNode, selection.anchorOffset] as const)),
    ...(focus ?? ([selection.focusNode, selection.focusOffset] as const)),
  );
}
