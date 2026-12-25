import type { Metadata } from "next";

export type Post = {
  slug: string;
  title: string;
  description: string;
  /* ISO date, YYYY-MM-DD */
  date: string;
};

/* Newest first. To add a post: an entry here, plus
   app/(navbar)/blog/<slug>/page.tsx and an opengraph-image.jpg next to it. */
export const posts = [
  {
    slug: "cheap-is-not-inexpensive",
    title: "Cheap is not the same as inexpensive",
    description:
      "My first blog post, about two plastic boxes and why only one of them feels billig.",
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
