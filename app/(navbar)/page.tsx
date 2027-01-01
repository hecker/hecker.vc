import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { preload } from "react-dom";
import { cacheLife } from "next/cache";
import avatar from "app/(navbar)/jan.jpeg";
import contactData from "../card/contact.json";
import SpotifyStatus from "components/spotify-status";
import EntityLink from "components/entity-link";
import Page from "components/page";
import PrefetchLink from "components/prefetch-link";
import {
  SpotifyFollowers,
  GithubFollowers,
  WeightKg,
  InlineNumberSkeleton,
} from "components/metrics";

type Project = {
  name: string;
  href: string;
  note: string;
  source?: string;
};

const projects: Project[] = [
  {
    name: "steuer.so",
    href: "https://steuer.so/?utm_source=hecker.vc&utm_medium=referral&utm_campaign=personal-site&utm_content=home",
    note: "Prepare your German taxes yourself, with your AI agent.",
    source: "https://github.com/hecker/steuern",
  },
];

// cacheComponents forbids the current time in the static shell; a cached
// component re-evaluates daily instead.
async function Age() {
  "use cache";
  cacheLife("days");
  const today = new Date();
  const birth = new Date(contactData.birthdate);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return <>{age}</>;
}

export default function HomePage() {
  // Start the now-playing request with the HTML instead of after hydration;
  // SpotifyStatus's first fetch() picks up the preloaded response.
  preload("/api/spotify", { as: "fetch", crossOrigin: "anonymous" });
  return (
    <Page
      title="Jan Hecker"
      titleClassName="text-neutral-900 dark:text-neutral-50"
      className="max-w-[540px]"
    >
      <div className="text-neutral-700 dark:text-neutral-300">
        <p>
          I'm building{" "}
          <EntityLink
            href="https://anivahealth.com/?utm_source=hecker.vc&utm_medium=referral&utm_campaign=personal-site&utm_content=home"
            logo="/logos/aniva.png"
          >
            Aniva
          </EntityLink>
          , Europe’s diagnostics infrastructure. Offer lab tests in any town,
          through one API.
        </p>
      </div>
      <div className="flex items-center gap-para">
        <Image
          title="Jan Hecker"
          alt="Jan Hecker"
          className="size-[88px] rounded-full grayscale pointer-events-none ring-1 ring-black/5 dark:ring-white/10"
          src={avatar}
          placeholder="blur"
          width={176}
          height={176}
          priority
          draggable={false}
        />
        <div className="space-y-row text-[15px] leading-6">
          <SpotifyStatus />
          <SpotifyFollowers />
          <GithubFollowers />
        </div>
      </div>
      <div className="space-y-para text-neutral-700 dark:text-neutral-300">
        <p>
          Before that, I founded{" "}
          <EntityLink logo="/logos/vamos.png">vamos!</EntityLink>, which was{" "}
          <Link
            className="link"
            href="https://www.businessinsider.de/gruenderszene/business/koelner-studenten-app-wird-an-jodel-verkauft-kommt-jetzt-der-relaunch/"
            target="_blank"
            rel="noopener noreferrer"
          >
            acquired
          </Link>{" "}
          by{" "}
          <EntityLink href="https://jodel.com/de/" logo="/logos/jodel.png">
            Jodel
          </EntityLink>
          .
        </p>
        <p>
          Curious builder and health enthusiast. <Age /> years old, working out
          more, currently at{" "}
          <PrefetchLink className="link" href="/weight">
            <Suspense fallback={<InlineNumberSkeleton />}>
              <WeightKg />
            </Suspense>{" "}
            kg
          </PrefetchLink>
          .
        </p>
      </div>
      <div className="text-neutral-700 dark:text-neutral-300">
        <h2 className="mb-heading font-medium tracking-[-0.02em] text-neutral-700 dark:text-neutral-200">
          Projects
        </h2>
        <ul className="space-y-row">
          {projects.map(({ name, href, note, source }) => (
            <li key={name}>
              <EntityLink href={href}>{name}</EntityLink>
              <p>
                {note}
                {source && (
                  <>
                    {" "}
                    <EntityLink href={source} aria-label={`${name} source`}>
                      Source
                    </EntityLink>
                  </>
                )}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </Page>
  );
}
