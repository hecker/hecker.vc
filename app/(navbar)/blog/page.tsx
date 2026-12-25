import type { Metadata } from "next";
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
    <section>
      <h1 className="text-2xl font-medium tracking-[-0.025em]">Blog</h1>
      <div className="prose prose-neutral dark:prose-invert text-neutral-800 dark:text-neutral-200">
        <ul className="list-none pl-0">
          {posts.map(({ slug, title, date }) => (
            <li
              key={slug}
              className="flex flex-col pl-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
            >
              <PrefetchLink href={`/blog/${slug}`}>{title}</PrefetchLink>
              <PostDate date={date} className="shrink-0 text-sm" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
