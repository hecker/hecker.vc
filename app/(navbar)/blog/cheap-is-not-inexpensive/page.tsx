import Link from "next/link";
import type { ReactNode } from "react";
import { PostArticle, PostImage } from "components/post";
import { getPost, postMetadata } from "lib/posts";
import fiveHeights from "./five-heights.png";
import mepalCup from "./mepal-cup.jpg";
import sideViews from "./side-views.png";
import tupperwareLid from "./tupperware-lid.jpg";
import twoBoxes from "./two-boxes.jpg";

const post = getPost("cheap-is-not-inexpensive");

export const metadata = postMetadata(post);

function Source({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </Link>
  );
}

export default function CheapIsNotInexpensivePage() {
  return (
    <PostArticle post={post}>
      <p>Two plastic boxes on my table.</p>
      <p>
        Left: a muesli cup from Mepal (with the mymuesli logo on it). Right:
        Tupperware, around 40 years old.
      </p>
      <PostImage
        src={twoBoxes}
        alt="Blue Mepal muesli cup next to an old white Tupperware box"
        priority
      />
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
      <PostImage
        src={sideViews}
        alt="Side views from the original patents: the Mepal top is rounded, the Tupperware lid is flat"
      />
      <h2>Somebody drew this</h2>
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
      <PostImage
        src={tupperwareLid}
        alt="Tupperware lid today next to its 1982 patent drawing"
      />
      <p>
        The box comes in{" "}
        <Source href="https://patents.google.com/patent/USD276400S/en">
          five heights
        </Source>{" "}
        and they all have the same top. Plus a window at the end, so you see
        what’s inside. Somebody really thought about your kitchen cupboard
        there.
      </p>
      <PostImage
        src={fiveHeights}
        alt="1982 patent drawing of the Tupperware containers in five heights"
        className="max-w-md"
      />
      <h2>And Mepal?</h2>
      <p>
        The cup is{" "}
        <Source href="https://patents.google.com/patent/USD809914S1/en">
          from 2016
        </Source>
        , by Johan Weernink. He worked at Mepal for 40 years and{" "}
        <Source href="https://www.deepsnieuws.nl/diepenheimer-johan-weernink-ridder-in-de-orde-van-oranje-nassau/">
          designed 504 products there
        </Source>
        . The cup even won an iF Design Award. So not some random guy!
      </p>
      <PostImage
        src={mepalCup}
        alt="Mepal cup today next to its 2016 patent drawing"
      />
      <p>
        And there are good ideas in it. Muesli and yoghurt stay separate, both
        halves have their own lid, and{" "}
        <Source href="https://www.mepal.com/en/lunch-pot-ellipse-vivid-blue-107648010100">
          the lids fit on both
        </Source>
        . Honestly, it also looks nicer than the Tupperware.
      </p>
      <p>
        But then the top is round. How do you think about all of this and then
        miss that?
      </p>
      <h2>Günstig vs. billig</h2>
      <p>
        In German we have two words for cheap. <em>Günstig</em> = doesn’t cost
        much. <em>Billig</em> = doesn’t cost much and you notice it.
      </p>
      <p>
        Both of these are günstig. But only the left one is billig (for me).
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
