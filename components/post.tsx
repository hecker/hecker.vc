import clsx from "clsx";
import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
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
      <h1 className="text-2xl font-medium tracking-[-0.025em]">{post.title}</h1>
      <PostDate date={post.date} className="mt-2 block text-sm" />
      <div className="prose prose-neutral dark:prose-invert text-neutral-800 dark:text-neutral-200">
        {children}
      </div>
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
