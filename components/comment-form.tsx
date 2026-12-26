"use client";

import clsx from "clsx";
import { useEffect, useRef, useState, useTransition } from "react";
import { submitComment } from "components/comment-actions";

const MAX_NAME = 60;
const MAX_BODY = 1500;
const NAME_STORAGE_KEY = "hecker-comment-name";

type Feedback =
  | { kind: "approved"; message: string }
  | { kind: "pending"; message: string }
  | { kind: "error"; message: string }
  | null;

export default function CommentForm({
  slug,
  className,
}: {
  slug: string;
  className?: string;
}) {
  const mountedAtRef = useRef<number>(0);
  const loadedStoredNameRef = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [savedName, setSavedName] = useState("");
  const [body, setBody] = useState("");
  const [website, setWebsite] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    mountedAtRef.current = Date.now();
  }, []);

  const hasUnsavedName = name.trim().length > 0 && name.trim() !== savedName;
  const expanded =
    isFocused || body.length > 0 || hasUnsavedName || feedback !== null;
  const canSubmit =
    name.trim().length > 0 && body.trim().length > 0 && !isPending;

  function handleFocus() {
    setIsFocused(true);
    if (!loadedStoredNameRef.current) {
      loadedStoredNameRef.current = true;
      try {
        const stored = localStorage.getItem(NAME_STORAGE_KEY)?.trim() ?? "";
        if (stored) {
          setSavedName(stored);
          setName((current) => current || stored);
        }
      } catch {
        // Storage unavailable (private mode); ignore.
      }
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isPending) return;

    // Let honeypot submissions reach the server action so bots get a quiet 200.
    if (!website.trim()) {
      if (!body.trim()) {
        textareaRef.current?.focus();
        setFeedback({ kind: "error", message: "Write a comment first." });
        return;
      }
      if (!name.trim()) {
        nameRef.current?.focus();
        setFeedback({ kind: "error", message: "Add your name." });
        return;
      }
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

      const trimmedName = name.trim();
      setSavedName(trimmedName);
      try {
        localStorage.setItem(NAME_STORAGE_KEY, trimmedName);
      } catch {
        // Storage unavailable; ignore.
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
      onFocus={handleFocus}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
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

      {/* Single unified composer: slim single-line box at rest, smoothly
          reveals the inline Name + Post bar inside the same border on focus. */}
      <div
        onMouseDown={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest("textarea, input, button, label")) return;
          e.preventDefault();
          if (!expanded) textareaRef.current?.focus();
        }}
        className={clsx(
          "rounded-lg border border-neutral-200 bg-transparent",
          "transition-[border-color,box-shadow] duration-150 ease-out motion-reduce:transition-none",
          "focus-within:border-neutral-400 focus-within:ring-2 focus-within:ring-[#bf502b]/12",
          "dark:border-neutral-800 dark:focus-within:border-neutral-600 dark:focus-within:ring-[#d97757]/15",
        )}
      >
        <label htmlFor={`comment-body-${slug}`} className="sr-only">
          Comment
        </label>
        <textarea
          ref={textareaRef}
          id={`comment-body-${slug}`}
          name="body"
          rows={1}
          placeholder="Add a comment…"
          maxLength={MAX_BODY}
          disabled={isPending}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            if (feedback) setFeedback(null);
          }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          className={clsx(
            "block w-full resize-none border-0 bg-transparent px-3.5 py-2.5 text-base leading-relaxed text-neutral-900 placeholder:text-neutral-400 sm:text-[15px]",
            "outline-none focus:outline-none focus-visible:outline-none",
            "max-h-80 [field-sizing:content] transition-[min-height] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
            expanded ? "min-h-[68px]" : "min-h-[42px]",
            "disabled:opacity-50 dark:text-neutral-100 dark:placeholder:text-neutral-500",
          )}
        />

        <div
          data-open={expanded ? "true" : "false"}
          className={clsx(
            "grid transition-[grid-template-rows] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
            expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
          )}
        >
          <div
            className={clsx(
              "min-h-0 overflow-hidden transition-opacity duration-150 ease-out motion-reduce:transition-none",
              expanded ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-neutral-100 px-3.5 py-2 dark:border-neutral-800/80">
              <label htmlFor={`comment-name-${slug}`} className="sr-only">
                Your name
              </label>
              <input
                ref={nameRef}
                id={`comment-name-${slug}`}
                type="text"
                name="name"
                autoComplete="name"
                placeholder="Your name"
                maxLength={MAX_NAME}
                tabIndex={expanded ? 0 : -1}
                disabled={isPending}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (feedback?.kind === "error") setFeedback(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                className={clsx(
                  "min-w-[120px] flex-1 border-0 bg-transparent py-0.5 text-base text-neutral-800 placeholder:text-neutral-400 sm:text-sm",
                  "outline-none focus:outline-none focus-visible:outline-none",
                  "disabled:opacity-50 dark:text-neutral-200 dark:placeholder:text-neutral-500",
                )}
              />

              <div className="ml-auto flex items-center gap-2.5">
                {feedback && (
                  <p
                    role="status"
                    aria-live="polite"
                    className={clsx(
                      "text-xs",
                      feedback.kind === "error"
                        ? "text-[#bf502b] dark:text-[#d97757]"
                        : "text-neutral-500 dark:text-neutral-400",
                    )}
                  >
                    {feedback.message}
                  </p>
                )}

                <button
                  type="submit"
                  tabIndex={expanded ? 0 : -1}
                  disabled={isPending}
                  aria-disabled={!canSubmit}
                  className={clsx(
                    "inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium",
                    "transition-[background-color,color,scale,opacity] duration-[120ms] ease-out motion-reduce:transition-none",
                    "focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d97757]",
                    canSubmit
                      ? "bg-neutral-900 text-white hover:bg-neutral-800 active:scale-[0.97] dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
                      : "bg-neutral-100 text-neutral-400 dark:bg-neutral-800/70 dark:text-neutral-500",
                    "disabled:pointer-events-none disabled:opacity-50",
                  )}
                >
                  {isPending ? "Posting…" : "Post"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
