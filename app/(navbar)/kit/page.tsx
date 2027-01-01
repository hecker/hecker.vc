import type { Metadata } from "next";
import EntityLink from "components/entity-link";
import Page, { Prose } from "components/page";
import WishEntry from "components/wish-entry";

export const metadata: Metadata = {
  title: "Kit",
  description: "Hardware, tools and apps I use every day.",
};

type Item = {
  name: string;
  href: string;
  logo: string;
  note: string;
  /* Not mine (yet): looks the same until you hover over it */
  wish?: boolean;
};

const hardware: Item[] = [
  {
    name: "MacBook Pro 14″ (2026)",
    href: "https://www.apple.com/macbook-pro/",
    logo: "/logos/apple.png",
    note: "M5 Pro, 18-core CPU, 20-core GPU, 64 GB unified memory, 2 TB, Space Black",
  },
  {
    name: "Mac mini",
    href: "https://www.apple.com/mac-mini/",
    logo: "/logos/apple.png",
    note: "M4, 10-core CPU, 24 GB, always-on home server for my agents",
  },
  {
    name: "Mac Studio",
    href: "https://www.apple.com/mac-studio/",
    logo: "/logos/apple.png",
    note: "M5 Ultra, 36-core CPU, 80-core GPU, 256 GB unified memory, 2 TB",
    wish: true,
  },
  {
    name: "Dell UltraSharp U3224KB",
    href: "https://www.dell.com/en-us/shop/dell-ultrasharp-32-6k-monitor-u3224kb/apd/210-bhbz/monitors-monitor-accessories",
    logo: "/logos/dell.png",
    note: "32″ 6K monitor",
  },
  {
    name: "NuPhy Air75 V3 Raycast Edition",
    href: "https://nuphy.com/products/nuphy-air75-v3-raycast-edition",
    logo: "/logos/nuphy.png",
    note: "daily driver",
  },
  {
    name: "Lofree Hyzen",
    href: "https://www.lofree.co/pages/hyzen",
    logo: "/logos/lofree.png",
    note: "the other keyboard on my desk",
  },
  {
    name: "Logitech MX Master 4",
    href: "https://www.logitech.com/products/mice/mx-master-4.html",
    logo: "/logos/logitech.png",
    note: "mouse",
  },
  {
    name: "iPhone",
    href: "https://support.apple.com/en-us/125090",
    logo: "/logos/apple.png",
    note: "phone",
  },
  {
    name: "Apple Watch",
    href: "https://www.apple.com/watch/",
    logo: "/logos/apple.png",
    note: "workouts & sleep",
  },
];

const building: Item[] = [
  {
    name: "Claude Code",
    href: "https://claude.com/product/claude-code",
    logo: "/logos/claude.png",
    note: "programming, with way too many MCP servers",
  },
  {
    name: "Orca",
    href: "https://www.onorca.dev",
    logo: "/logos/orca.png",
    note: "runs my coding agents in parallel, each in its own worktree",
  },
  {
    name: "Devin",
    href: "https://devin.ai",
    logo: "/logos/devin.png",
    note: "programming",
  },
  {
    name: "Linear",
    href: "https://linear.app",
    logo: "/logos/linear.png",
    note: "product & issue tracking",
  },
  {
    name: "Notion",
    href: "https://notion.grsm.io/xx5n064t2ldu",
    logo: "/logos/notion.png",
    note: "docs, notes & projects",
  },
  {
    name: "GitHub",
    href: "https://github.com",
    logo: "/logos/github.png",
    note: "code, and more and more of what used to live in Notion",
  },
  {
    name: "Granola",
    href: "https://join.granola.ai/t/kx3c279pvk",
    logo: "/logos/granola.png",
    note: "meeting notes",
  },
  {
    name: "Figma",
    href: "https://www.figma.com",
    logo: "/logos/figma.png",
    note: "designing",
  },
  {
    name: "Yaak",
    href: "https://yaak.app",
    logo: "/logos/yaak.png",
    note: "API client",
  },
  {
    name: "Tailscale",
    href: "https://tailscale.com",
    logo: "/logos/tailscale.png",
    note: "private network between my Macs and phone",
  },
  {
    name: "Raycast",
    href: "https://www.raycast.com",
    logo: "/logos/raycast.png",
    note: "launcher, replaces Spotlight",
  },
  {
    name: "Aside",
    href: "https://aside.com/r/9H4kmzxqic",
    logo: "/logos/aside.png",
    note: "AI browser",
  },
  {
    name: "Scape",
    href: "https://api.v2.scape.app/open?referral=01a264f9820f7672918f9e30c0d0c2066caba8ced6fc68f18a42f308",
    logo: "/logos/scape.png",
    note: "email",
  },
  {
    name: "Zeeg",
    href: "https://zeeg.cello.so/nPKEzGJGf2r",
    logo: "/logos/zeeg.png",
    note: "scheduling",
  },
  {
    name: "Things 3",
    href: "https://culturedcode.com/things/",
    logo: "/logos/things.png",
    note: "todos",
  },
  {
    name: "1Password",
    href: "https://1password.com",
    logo: "/logos/1password.png",
    note: "passwords",
  },
  {
    name: "Spotify",
    href: "https://open.spotify.com/user/eja8fqoy7qpqdm4bk7e5nt8o3",
    logo: "/logos/spotify.png",
    note: "music",
  },
];

const life: Item[] = [
  {
    name: "Revolut",
    href: "https://revolut.com/referral/jancled9gq!MAR1-23-AR",
    logo: "/logos/revolut.png",
    note: "personal banking",
  },
  {
    name: "Finom",
    href: "https://app.finom.co/r/M7r3mP07",
    logo: "/logos/finom.png",
    note: "banking for my side business",
  },
  {
    name: "Sleep Cycle",
    href: "https://apps.apple.com/redeem?ctx=offercodes&id=320606217&code=DREAMX3",
    logo: "/logos/sleep-cycle.png",
    note: "sleep tracking",
  },
  {
    name: "Flink",
    href: "https://bit.ly/3QQJ1he",
    logo: "/logos/flink.png",
    note: "grocery delivery",
  },
  {
    name: "NeoTaste",
    href: "https://neotaste.app/invite/JanHecker1",
    logo: "/logos/neotaste.png",
    note: "restaurant deals",
  },
];

function KitList({ title, items }: { title: string; items: Item[] }) {
  return (
    <>
      <h3 id={title.toLowerCase()}>{title}</h3>
      <ul>
        {items.map((item) => (
          <li key={item.name}>
            {item.wish ? (
              <WishEntry
                name={item.name}
                href={item.href}
                logo={item.logo}
                note={item.note}
              />
            ) : (
              <>
                <EntityLink href={item.href} logo={item.logo}>
                  {item.name}
                </EntityLink>
                , {item.note}
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export default function KitPage() {
  return (
    <Page title="Tech &amp; Tools Kit">
      <Prose>
        <p>
          The hardware and tools I use every day. Some links are referral links
          that support me at no extra cost to you.
        </p>
        <KitList title="Hardware" items={hardware} />
        <KitList title="Building" items={building} />
        <KitList title="Life" items={life} />
      </Prose>
    </Page>
  );
}
