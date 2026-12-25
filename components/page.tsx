import clsx from "clsx";
import React from "react";

/* The frame every page shares. All vertical distances come from the scale
   in global.css (row, heading, para, section), so pages set no margins of
   their own around the title or between blocks:

   <Page title="Blog">
     <Prose>…</Prose>       blocks are one `section` step apart
     <SomethingElse />
   </Page> */
export default function Page({
  title,
  titleClassName,
  className,
  children,
}: {
  title: React.ReactNode;
  titleClassName?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={className}>
      <PageTitle className={titleClassName}>{title}</PageTitle>
      <div className="space-y-section leading-body">{children}</div>
    </section>
  );
}

export function PageTitle({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <h1
      className={clsx(
        "mb-para text-2xl font-medium tracking-[-0.025em]",
        className,
      )}
    >
      {children}
    </h1>
  );
}

/* Running text. Its inner spacing is set in tailwind.config.ts. */
export function Prose({ children }: { children: React.ReactNode }) {
  return (
    <div className="prose prose-neutral dark:prose-invert text-neutral-800 dark:text-neutral-200">
      {children}
    </div>
  );
}
