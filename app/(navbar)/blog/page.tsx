import type { Metadata } from "next";
import Page, { Prose } from "components/page";
import PrefetchLink from "components/prefetch-link";
import { PostDate } from "components/post";
import { posts } from "lib/posts";

export const metadata: Metadata = {
  title: "Blog",
  description: "Things I write down.",
  alternates: { canonical: "/blog" },
};

export default function BlogPage() {
  return (
    <Page title="Blog">
      <Prose>
        <ul className="list-none pl-0">
          {posts.map(({ slug, title, titleLang, date }) => (
            <li
              key={slug}
              className="flex flex-col pl-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
            >
              <PrefetchLink href={`/blog/${slug}`} lang={titleLang}>
                {title}
              </PrefetchLink>
              <PostDate date={date} className="shrink-0 text-sm" />
            </li>
          ))}
        </ul>
      </Prose>
    </Page>
  );
}
