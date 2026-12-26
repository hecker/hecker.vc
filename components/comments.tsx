import CommentForm from "components/comment-form";
import { PostDate } from "components/post-date";
import { getApprovedComments, isCommentsEnabled } from "lib/comments";

export default async function PostComments({ slug }: { slug: string }) {
  if (!isCommentsEnabled()) return null;

  const comments = await getApprovedComments(slug);

  return (
    <section
      aria-labelledby="comments-heading"
      className="mt-chapter max-w-[65ch] border-t border-neutral-200 pt-section dark:border-neutral-800 print:hidden"
    >
      <h2
        id="comments-heading"
        className="text-xl leading-[1.6] font-medium tracking-[-0.02em] text-neutral-700 dark:text-neutral-200"
      >
        Comments
      </h2>

      {comments.length > 0 && (
        <ol className="mt-para space-y-para">
          {comments.map((comment) => (
            <li key={comment.id}>
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm">
                <span className="font-medium text-neutral-800 dark:text-neutral-200">
                  {comment.name}
                </span>
                <span
                  aria-hidden="true"
                  className="text-neutral-300 dark:text-neutral-700"
                >
                  ·
                </span>
                <PostDate date={comment.createdAt} className="text-sm" />
              </div>
              <p className="mt-row whitespace-pre-line text-pretty break-words text-[15px] leading-relaxed text-neutral-700 dark:text-neutral-300">
                {comment.body}
              </p>
            </li>
          ))}
        </ol>
      )}

      <CommentForm
        slug={slug}
        className={comments.length > 0 ? "mt-section" : "mt-para"}
      />
    </section>
  );
}
