import clsx from "clsx";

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
