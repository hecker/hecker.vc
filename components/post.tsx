import clsx from "clsx";
import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import Page, { Prose } from "components/page";
import type { Post } from "lib/posts";

export function PostDate({
  date,
  className,
}: {
  date: string;
  className?: string;
}) {
  return (
    <time
      dateTime={date}
      className={clsx("text-neutral-500 dark:text-neutral-400", className)}
    >
      {new Date(date).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      })}
    </time>
  );
}

export function PostArticle({
  post,
  children,
}: {
  post: Post;
  children: ReactNode;
}) {
  return (
    <article>
      <Page title={post.title}>
        <div className="space-y-para">
          <PostDate date={post.date} className="block text-sm" />
          <Prose>{children}</Prose>
        </div>
      </Page>
    </article>
  );
}

export function PostImage({
  src,
  alt,
  priority,
  className,
}: {
  src: StaticImageData;
  alt: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <figure className={className}>
      {/* The ring gives white drawings an edge on the white page; dark mode
          dims the paper a little so it doesn't glare. */}
      <Image
        src={src}
        alt={alt}
        sizes="(min-width: 936px) 690px, (min-width: 768px) calc(100vw - 182px), calc(100vw - 48px)"
        placeholder="blur"
        priority={priority}
        className="h-auto w-full rounded-lg ring-1 ring-black/10 dark:ring-white/10 dark:brightness-90"
      />
    </figure>
  );
}
