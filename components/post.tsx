import clsx from "clsx";
import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { PageTitle, Prose } from "components/page";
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
      {/* Not <Page>: the date sits closer to the title than content does. */}
      <PageTitle className="mb-row!">
        <span lang={post.titleLang}>{post.title}</span>
      </PageTitle>
      <PostDate date={post.date} className="block text-sm" />
      <div className="mt-section leading-body text-pretty [&_h2]:mt-chapter">
        <Prose>{children}</Prose>
      </div>
    </article>
  );
}

/* A picture that stands directly on the page. `drawing` is for
   dark lines on a transparent background: dark mode turns them light.
   `sizes` is the widest it gets on screen. */
export function PostImage({
  src,
  alt,
  sizes,
  drawing,
  priority,
  className,
}: {
  src: StaticImageData;
  alt: string;
  sizes: string;
  drawing?: boolean;
  priority?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      sizes={sizes}
      priority={priority}
      className={clsx("block h-auto", drawing && "dark:invert", className)}
    />
  );
}

/* A picture on its own line, from the left text edge. It sits closer to the
   text above it than to what follows. */
export function PostFigure({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <figure className={clsx("mt-para! mb-section!", className)}>
      {children}
    </figure>
  );
}

/* Paragraphs with a small picture beside them; on phones the picture goes
   below them. */
export function PostAside({
  image,
  children,
}: {
  image: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="my-section flex flex-col gap-para sm:my-para sm:flex-row sm:items-start sm:gap-10 [h2+&]:mt-0">
      <div className="min-w-0 flex-1 [&>:first-child]:mt-0 [&>:last-child]:mb-0">
        {children}
      </div>
      <div className="shrink-0">{image}</div>
    </div>
  );
}

/* Small print at the end of an article. */
export function PostFootnote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-chapter! text-sm text-neutral-500 dark:text-neutral-400">
      {children}
    </p>
  );
}
