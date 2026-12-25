import Link from "next/link";
import type { ReactNode } from "react";
import { PostArticle, PostAside, PostFigure, PostImage } from "components/post";
import { getPost, postMetadata } from "lib/posts";
import fiveHeights from "./five-heights.png";
import mepalCup from "./mepal-cup.png";
import mepalSide from "./mepal-side.png";
import tupperwareLid from "./tupperware-lid.png";
import tupperwareSide from "./tupperware-side.png";
import twoBoxes from "./two-boxes.png";

const post = getPost("cheap-is-not-inexpensive");

export const metadata = postMetadata(post);

const LUNCH_POT =
  "https://www.mepal.com/en/lunch-pot-ellipse-vivid-blue-107648010100";
const MYMUESLI = "https://www.mymuesli.com/search?q=mepal";
const MODULAR_MATE =
  "https://tupperware-eu.com/de/products/modulaire-basique-2-3-l";

function Source({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </Link>
  );
}

/* One side of the comparison: the drawing, with its top edge marked. The
   mark is drawn in the pixels of the image file. */
function SideView({
  mark,
  viewBox,
  path,
  name,
  designer,
  className,
  children,
}: {
  mark: string;
  viewBox: string;
  path: string;
  name: string;
  designer: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`text-center text-xs whitespace-nowrap sm:text-sm ${className}`}
    >
      <div className="mb-1 font-medium text-[#d97757]">{mark}</div>
      <div className="relative">
        {children}
        <svg
          aria-hidden="true"
          viewBox={viewBox}
          className="absolute inset-0 size-full overflow-visible fill-none stroke-[#d97757] stroke-3"
        >
          <path d={path} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="mt-heading font-medium">{name}</div>
      <div className="text-neutral-500 dark:text-neutral-400">{designer}</div>
    </div>
  );
}

export default function CheapIsNotInexpensivePage() {
  return (
    <PostArticle post={post}>
      <p>Two plastic boxes on my table.</p>
      <p>
        Left: a muesli cup from <Source href={LUNCH_POT}>Mepal</Source> (with
        the <Source href={MYMUESLI}>mymuesli</Source> logo on it). Right:{" "}
        <Source href={MODULAR_MATE}>Tupperware</Source>, around 40 years old.
      </p>
      <PostFigure className="w-4/5 max-w-[400px]">
        <PostImage
          src={twoBoxes}
          alt="Blue Mepal muesli cup next to an old white Tupperware box"
          sizes="400px"
          priority
          className="w-full"
        />
      </PostFigure>
      <p>
        Now take the top of the left one off and put it down. It can’t stand
        properly, because it’s rounded. Why?? You do this every single time you
        eat your muesli!
      </p>
      <p>
        The Tupperware lid is just flat. And it has a flap, so for pouring you
        don’t even have to take it off.
      </p>
      <p>You can even see it in the original drawings:</p>
      <PostFigure className="max-w-[440px]">
        <div className="flex items-end justify-between px-row">
          <SideView
            mark="rounded"
            viewBox="0 0 1528 2147"
            path="M70 60Q764 -46 1458 60"
            name="Mepal, 2016"
            designer="Johan Weernink"
            className="w-[38%]"
          >
            <PostImage
              src={mepalSide}
              alt="Side view of the Mepal cup from its patent: the top is rounded"
              sizes="170px"
              drawing
              className="w-full"
            />
          </SideView>
          <SideView
            mark="flat"
            viewBox="0 0 718 722"
            path="M24 7L694 11"
            name="Tupperware, 1982"
            designer="Bob Daenen, Rino Conti"
            className="w-[46%]"
          >
            <PostImage
              src={tupperwareSide}
              alt="Side view of the Tupperware box from its patent: the lid is flat"
              sizes="205px"
              drawing
              className="w-full"
            />
          </SideView>
        </div>
        <figcaption className="mt-heading! text-center text-xs! text-balance">
          Side views from the original US design patents (D809,914 and Des.
          276,400). Not to scale.
        </figcaption>
      </PostFigure>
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
        </Source>{" "}
        and they all have the same top. Plus a window at the end, so you see
        what’s inside. Somebody really thought about your kitchen cupboard
        there.
      </p>
      <PostFigure className="max-w-[560px]">
        <PostImage
          src={fiveHeights}
          alt="The Tupperware box in five heights, drawings from the 1982 patent"
          sizes="560px"
          drawing
          className="w-full"
        />
      </PostFigure>
      <h2>And Mepal?</h2>
      <PostAside
        image={
          <PostImage
            src={mepalCup}
            alt="Mepal cup seen from above, drawing from the 2016 patent"
            sizes="130px"
            drawing
            className="w-[130px]"
          />
        }
      >
        <p>
          The cup is{" "}
          <Source href="https://patents.google.com/patent/USD809914S1/en">
            from 2016
          </Source>
          , by Johan Weernink. He worked at Mepal for 40 years and{" "}
          <Source href="https://www.deepsnieuws.nl/diepenheimer-johan-weernink-ridder-in-de-orde-van-oranje-nassau/">
            designed 504 products there
          </Source>
          . The cup even won an{" "}
          <Source href="https://ifdesign.com/en/winner-ranking/project/mepal-lunchpot/235359">
            iF Design Award
          </Source>
          . So not some random guy!
        </p>
        <p>
          And there are good ideas in it. Muesli and yoghurt stay separate, both
          halves have their own lid, and{" "}
          <Source href={LUNCH_POT}>the lids fit on both</Source>. Honestly, it
          also looks nicer than the Tupperware.
        </p>
      </PostAside>
      <p>
        But then the top is round. How do you think about all of this and then
        miss that? And I honestly don’t get why this one gets the award. Did
        nobody on the jury put the lid down?
      </p>
      <h2>Günstig vs. billig</h2>
      <p>
        In German we have two words for cheap. <em>Günstig</em> = doesn’t cost
        much. <em>Billig</em> = doesn’t cost much and you notice it.
      </p>
      <p>
        Funny thing is, it’s not even about the price here. The cup is{" "}
        <Source href={MYMUESLI}>about €17</Source>, a new Tupperware box like
        mine <Source href={MODULAR_MATE}>about €20</Source>. Not nothing for a
        plastic box! But only the left one feels billig (for me). It’s about the
        principle.
      </p>
      <p>
        And I don’t mean everything has to be super high quality. It’s a plastic
        box! But if a product should last 40 years, somebody has to sit down and
        really use it first. Where do I put the lid? How do I pour? Does it fit
        in the cupboard?
      </p>
      <p>
        For me that’s the German quality thing. Well, Mepal is Dutch, Tupperware
        is American and Bob is Belgian. So much for that. :-) But you know what
        I mean. And I feel like it’s gone in so many products.
      </p>
      <p>
        Props to my dad here, by the way. He drilled the word <em>Qualität</em>{" "}
        into me. Apparently it worked, I’m writing a blog post about lids.
      </p>
      <p>
        So, product designers: please spend more time with your own stuff. Take
        the lid off, put it down, see what happens.
      </p>
      <p>
        <em>
          Drawings: US design patents Des. 277,724, Des. 276,400 (Dart
          Industries, filed 1982) and D809,914 (Rosti Mepal, filed 2016).
        </em>
      </p>
    </PostArticle>
  );
}
