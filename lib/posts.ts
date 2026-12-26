import type { Metadata } from "next";

export type Post = {
  slug: string;
  title: string;
  /* Set when the title is not in English, for screen readers. */
  titleLang?: string;
  description: string;
  /* ISO date, YYYY-MM-DD */
  date: string;
};

/* Newest first. To add a post: an entry here, plus
   app/(navbar)/blog/<slug>/page.tsx and an opengraph-image.jpg next to it. */
export const posts = [
  {
    slug: "guenstig-is-not-billig",
    title: "Günstig ≠ billig",
    titleLang: "de",
    description:
      "Two plastic boxes, one rounded lid, and why good quality doesn’t have to be premium.",
    date: "2026-12-25",
  },
] as const satisfies readonly Post[];

export function getPost(slug: (typeof posts)[number]["slug"]): Post {
  return posts.find((post) => post.slug === slug)!;
}

export function postMetadata({ slug, title, description, date }: Post) {
  const url = `/blog/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "Jan Hecker",
      locale: "en-US",
      type: "article",
      publishedTime: date,
      authors: ["Jan Hecker"],
    },
    twitter: {
      title,
      description,
      card: "summary_large_image",
      creator: "@janheckercom",
      site: "@janheckercom",
    },
  } satisfies Metadata;
}
