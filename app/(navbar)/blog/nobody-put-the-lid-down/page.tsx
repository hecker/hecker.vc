import Link from "next/link";
import type { ReactNode } from "react";
import {
  PostArticle,
  PostAside,
  PostFigure,
  PostFootnote,
  PostImage,
} from "components/post";
import { getPost, postMetadata } from "lib/posts";
import fiveHeights from "./five-heights.png";
import mepalSide from "./mepal-side.png";
import tupperwareLid from "./tupperware-lid.png";
import tupperwareSide from "./tupperware-side.png";

const post = getPost("nobody-put-the-lid-down");

export const metadata = postMetadata(post);

const LUNCH_POT =
  "https://www.mepal.com/en/lunch-pot-ellipse-vivid-blue-107648010100";
const MODULAR_MATE =
  "https://tupperware-eu.com/de/products/modulaire-basique-2-3-l";

function Source({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </Link>
  );
}

/* A German word, so that screen readers pronounce it as one. */
function German({ children }: { children: ReactNode }) {
  return <span lang="de">{children}</span>;
}

/* One side of the comparison: the drawing, with its top edge marked. The
   mark follows the contour in the pixels of the image file; `reference` is a
   straight dashed line to compare it with. */
function SideView({
  mark,
  viewBox,
  path,
  reference,
  name,
  designer,
  className,
  children,
}: {
  mark: string;
  viewBox: string;
  path: string;
  reference?: string;
  name: string;
  designer: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`text-center text-xs whitespace-nowrap sm:text-sm ${className}`}
    >
      <div className="mb-1 font-medium text-[#bf502b] dark:text-[#d97757]">
        {mark}
      </div>
      <div className="relative">
        {children}
        <svg
          aria-hidden="true"
          viewBox={viewBox}
          className="absolute inset-0 size-full overflow-visible fill-none stroke-[#bf502b] stroke-3 dark:stroke-[#d97757]"
        >
          {reference && (
            <path
              d={reference}
              vectorEffect="non-scaling-stroke"
              strokeDasharray="4 4"
              className="stroke-neutral-500 stroke-1 dark:stroke-neutral-400"
            />
          )}
          <path d={path} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="mt-heading font-medium">{name}</div>
      <div className="text-neutral-500 dark:text-neutral-400">{designer}</div>
    </div>
  );
}

export default function ArticlePage() {
  return (
    <PostArticle post={post}>
      <p>This is my first blog post, and it’s about two plastic boxes.</p>
      <p>
        On the left, a muesli cup from <Source href={LUNCH_POT}>Mepal</Source>.
        On the right, a <Source href={MODULAR_MATE}>Tupperware</Source> box
        that’s around 40 years old.
      </p>
      <PostFigure className="max-w-[570px]">
        <div className="flex items-end justify-between">
          <SideView
            mark="rounded"
            viewBox="0 0 1532 2151"
            path="M75 65.7L190 48.6L305 34.7L420 23.8L535 16.1L650 11.5L766 9.9L881 11.4L996 16L1111 23.7L1226 34.4L1341 48.3L1456 65.2"
            reference="M-75 9.9H1607"
            name="Mepal, 2016"
            designer="Johan Weernink"
            className="w-[40%] sm:w-[37%]"
          >
            <PostImage
              src={mepalSide}
              alt="Side view of the Mepal cup from its patent: the top is rounded"
              sizes="210px"
              drawing
              priority
              className="w-full"
            />
          </SideView>
          <SideView
            mark="flat"
            viewBox="0 0 722 726"
            path="M26 8L696 12"
            name="Tupperware, 1982"
            designer="Bob Daenen, Rino Conti"
            className="w-[50%] sm:w-[46%]"
          >
            <PostImage
              src={tupperwareSide}
              alt="Side view of the Tupperware box from its patent: the lid is flat"
              sizes="262px"
              drawing
              priority
              className="w-full"
            />
          </SideView>
        </div>
        <figcaption className="mt-heading! text-[11px]! sm:text-xs!">
          Side views from the original US design patents. Not to scale.
        </figcaption>
      </PostFigure>
      <p>
        Take the top of the cup off and put it down. It can’t stand properly,
        because it’s rounded. And you do this every single time you eat your
        muesli!
      </p>
      <p>
        The Tupperware lid is just flat. It also has a flap, so for pouring you
        don’t even have to take it off.
      </p>
      <p>
        In German we have two words for cheap. <em lang="de">Günstig</em> means
        it doesn’t cost much. <em lang="de">Billig</em> means it doesn’t cost
        much, and you notice it. But I don’t think <German>billig</German> is
        really about the price. The cup is{" "}
        <Source href={LUNCH_POT}>about €17</Source>, and a new Tupperware box is{" "}
        <Source href={MODULAR_MATE}>about €20</Source>. The cup feels{" "}
        <German>billig</German> to me because of that one moment when I put the
        top down.
      </p>
      <h2>Somebody drew this</h2>
      <PostAside
        image={
          <PostImage
            src={tupperwareLid}
            alt="Tupperware lid with its flap open, drawing from the 1982 patent"
            sizes="220px"
            drawing
            className="w-[220px] md:w-[200px] lg:w-[220px]"
          />
        }
      >
        <p>
          I went down the rabbit hole a bit. Both have a US design patent, with
          drawings and everything.
        </p>
        <p>
          The Tupperware lid is{" "}
          <Source href="https://patents.google.com/patent/USD277724S/en">
            from 1982
          </Source>
          , by Bob Daenen (a Belgian designer) and Martin J. Wolff. It’s exactly
          the lid on my table. Same hinges, same little tab at the front.
        </p>
      </PostAside>
      <p>
        The box comes in{" "}
        <Source href="https://patents.google.com/patent/USD276400S/en">
          five heights
        </Source>
        , and they all have the same top. There’s also a window at the end, so
        you can see what’s inside. Somebody really thought about your kitchen
        cupboard there.
      </p>
      <PostFigure>
        <PostImage
          src={fiveHeights}
          alt="The Tupperware box in five heights, drawings from the 1982 patent"
          sizes="690px"
          drawing
          className="w-full"
        />
      </PostFigure>
      <p>
        The cup is{" "}
        <Source href="https://patents.google.com/patent/USD809914S1/en">
          from 2016
        </Source>
        , by Johan Weernink. He worked at Mepal for 40 years and{" "}
        <Source href="https://www.deepsnieuws.nl/diepenheimer-johan-weernink-ridder-in-de-orde-van-oranje-nassau/">
          designed 504 products there
        </Source>
        , so he’s not some random guy. And there are good ideas in it: muesli
        and yoghurt stay separate, and{" "}
        <Source href={LUNCH_POT}>the lids fit on both halves</Source>. It even
        won an{" "}
        <Source href="https://ifdesign.com/en/winner-ranking/project/mepal-lunchpot/235359">
          iF Design Award
        </Source>
        .
      </p>
      <p>
        So it wasn’t a lack of talent. And I doubt that a flat top costs more
        than a rounded one. Somebody should have put it down once.
      </p>
      <h2>Good enough for the rich</h2>
      <p>
        Funny thing is, one of the people who helped start iF, the organisation
        behind that award, was Wilhelm Wagenfeld. He came from the Bauhaus and
        said that good household products should always be{" "}
        <Source href="https://ifdesign.com/en/if-magazine/industrial-design-pioneer-wilhelm-wagenfeld-and-if">
          “cheap enough for the worker and good enough for the rich”
        </Source>
        . Around 1938 he designed{" "}
        <Source href="https://collections.vam.ac.uk/item/O121129">
          storage boxes
        </Source>{" "}
        that stack and fit together. Pretty much the Tupperware idea, but in
        glass.
      </p>
      <p>
        I really like that thinking. Good quality was supposed to be the normal
        version. Today it’s often the upgrade: if you want the product somebody
        thought through, you buy the premium one.
      </p>
      <p>
        I don’t need a premium muesli cup. I just want the €17 one to stand.
      </p>
      <h2>Put the lid down</h2>
      <p>
        So here’s my test for product designers, and it works for software too.
        Use your own product for a week, like a normal person. Look for the
        thing you do every single time, and fix that before you touch anything
        else. Where do I put the lid? How do I pour? Does it fit in the
        cupboard?
      </p>
      <p>
        I build products myself, and I’m sure there are a few rounded lids in
        there too.
      </p>
      <p>
        Props to my dad here: he’s the one who drilled{" "}
        <em lang="de">Qualität</em> into me. I guess it worked, because now I’m
        writing about lids.
      </p>
      <PostFootnote>
        Drawings: US design patents Des. 277,724, Des. 276,400 (Dart Industries,
        filed 1982) and D809,914 (Rosti Mepal, filed 2016).
      </PostFootnote>
    </PostArticle>
  );
}
