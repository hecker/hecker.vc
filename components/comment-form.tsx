"use client";

import clsx from "clsx";
import { useEffect, useRef, useState, useTransition } from "react";
import { submitComment } from "components/comment-actions";

const MAX_NAME = 60;
const MAX_BODY = 1500;

type Feedback =
  | { kind: "approved"; message: string }
  | { kind: "pending"; message: string }
  | { kind: "error"; message: string }
  | null;

const fieldClass = clsx(
  "w-full rounded-md border border-neutral-200 bg-transparent px-3 text-base text-neutral-900 placeholder:text-neutral-400 sm:text-sm",
  "transition-[border-color,box-shadow] duration-150 ease-out motion-reduce:transition-none",
  "focus-visible:border-[#bf502b] focus-visible:ring-1 focus-visible:ring-[#bf502b]/30 focus-visible:outline-none",
  "disabled:opacity-50",
  "dark:border-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500",
  "dark:focus-visible:border-[#d97757] dark:focus-visible:ring-[#d97757]/35",
);

export default function CommentForm({
  slug,
  className,
}: {
  slug: string;
  className?: string;
}) {
  const mountedAtRef = useRef<number>(0);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [website, setWebsite] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    mountedAtRef.current = Date.now();
  }, []);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isPending) return;

    // Let honeypot submissions reach the server action so bots get a quiet 200.
    if (!website.trim() && (!name.trim() || !body.trim())) {
      setFeedback({
        kind: "error",
        message: "Please enter your name and a comment.",
      });
      return;
    }

    const elapsedMs = mountedAtRef.current
      ? Date.now() - mountedAtRef.current
      : 0;

    setFeedback(null);
    startTransition(async () => {
      const result = await submitComment({
        slug,
        name,
        body,
        website,
        elapsedMs,
      });

      if (!result.ok) {
        setFeedback({ kind: "error", message: result.error });
        return;
      }

      setBody("");
      setWebsite("");
      setFeedback(
        result.status === "pending"
          ? {
              kind: "pending",
              message: "Posted — comments with links appear once checked.",
            }
          : { kind: "approved", message: "Posted." },
      );
    });
  }

  return (
    <form
      method="post"
      onSubmit={handleSubmit}
      noValidate
      className={clsx("relative", className)}
    >
      {/* Offscreen honeypot field for bots; ignored by keyboard and screen readers. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] size-px overflow-hidden opacity-0"
      >
        <label htmlFor={`comment-website-${slug}`}>Website</label>
        <input
          id={`comment-website-${slug}`}
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="space-y-heading">
        <div>
          <label htmlFor={`comment-name-${slug}`} className="sr-only">
            Name
          </label>
          <input
            id={`comment-name-${slug}`}
            type="text"
            name="name"
            autoComplete="name"
            placeholder="Name"
            maxLength={MAX_NAME}
            disabled={isPending}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (feedback?.kind === "error") setFeedback(null);
            }}
            className={clsx(fieldClass, "h-9 sm:max-w-[240px]")}
          />
        </div>

        <div>
          <label htmlFor={`comment-body-${slug}`} className="sr-only">
            Comment
          </label>
          <textarea
            id={`comment-body-${slug}`}
            name="body"
            rows={3}
            placeholder="Comment"
            maxLength={MAX_BODY}
            disabled={isPending}
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              if (feedback?.kind === "error") setFeedback(null);
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            className={clsx(
              fieldClass,
              "block min-h-[88px] max-h-80 resize-none py-2 leading-relaxed [field-sizing:content]",
            )}
          />
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="submit"
            disabled={isPending}
            className={clsx(
              "inline-flex h-9 items-center rounded-md border border-neutral-200 px-3.5 text-sm font-medium text-neutral-800",
              "transition-[background-color,scale,opacity] duration-150 ease-out motion-reduce:transition-none",
              "hover:bg-neutral-100 active:scale-[0.97]",
              "focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d97757]",
              "disabled:pointer-events-none disabled:opacity-50",
              "dark:border-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-900",
            )}
          >
            {isPending ? "Posting…" : "Post comment"}
          </button>

          {feedback && (
            <p
              role="status"
              aria-live="polite"
              className={clsx(
                "text-sm",
                feedback.kind === "error"
                  ? "text-[#bf502b] dark:text-[#d97757]"
                  : "text-neutral-500 dark:text-neutral-400",
              )}
            >
              {feedback.message}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
