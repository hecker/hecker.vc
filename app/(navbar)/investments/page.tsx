import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import EntityLink from "components/entity-link";
import { isUnlockingGame, UNLOCK_COOKIE } from "lib/ttt";
import { currentReader, googleConfig } from "./access";
import LogView from "./log-view";
import { getPortfolio, type Holding } from "./portfolio";
import Game from "./game";

/* Hidden on purpose: no nav link, no sitemap entry, no index. */
export const metadata: Metadata = {
  title: "Investments",
  robots: { index: false, follow: false },
};

export default function InvestmentsPage() {
  return (
    <section>
      <Suspense>
        <Gate />
      </Suspense>
    </section>
  );
}

/* Three steps: win the game, sign in with Google, see the list. */
async function Gate() {
  const moves = (await cookies()).get(UNLOCK_COOKIE)?.value ?? "";
  if (!isUnlockingGame([...moves].map(Number))) return <Game />;

  const reader = await currentReader();
  if (!reader) return <SignIn />;

  const portfolio = await getPortfolio();

  return (
    <>
      <LogView />
      <h1 className="text-2xl font-medium tracking-[-0.025em]">Investments</h1>
      <div className="prose prose-neutral dark:prose-invert text-neutral-800 dark:text-neutral-200">
        <p>Companies I back as an angel, and funds I&rsquo;m an LP in.</p>
        {[...portfolio].map(([title, items]) => (
          <List key={title} title={title} items={items} />
        ))}
      </div>
    </>
  );
}

function SignIn() {
  return (
    <>
      <h1 className="text-2xl font-medium tracking-[-0.025em]">Investments</h1>
      <p className="my-5 max-w-[600px] text-neutral-800 dark:text-neutral-200">
        You won. Sign in with Google to see the list. Any account works, I just
        like to know who&rsquo;s reading.
      </p>
      {googleConfig() ? (
        <a
          href="/investments/login"
          className="inline-flex h-10 items-center rounded-md border border-neutral-200 px-3 text-neutral-800 transition-[background-color,scale] duration-150 ease-out hover:bg-neutral-100 active:scale-[0.97] dark:border-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-900"
        >
          Sign in with Google
        </a>
      ) : (
        <p className="text-neutral-500 dark:text-neutral-400">
          Sign-in is not set up yet.
        </p>
      )}
    </>
  );
}

function List({ title, items }: { title: string; items: Holding[] }) {
  return (
    <>
      <h3>{title}</h3>
      <ul className="not-prose space-y-3">
        {items.map((item) => (
          <li
            key={item.name}
            className="flex items-baseline justify-between gap-4"
          >
            <span className="min-w-0 pointer-fine:truncate">
              <EntityLink
                href={item.href}
                logo={item.logo}
                className="t-entity-list"
              >
                {item.name}
              </EntityLink>
              <span className="text-neutral-500 dark:text-neutral-400">
                , {item.note}
              </span>
            </span>
            <span className="shrink-0 tabular-nums text-neutral-500 dark:text-neutral-400">
              {item.stage} · {item.year}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
