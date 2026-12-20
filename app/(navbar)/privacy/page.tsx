import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What this site collects and why.",
};

export default function PrivacyPage() {
  return (
    <section>
      <h1 className="text-2xl font-medium tracking-[-0.025em]">Privacy</h1>
      <div className="prose prose-neutral dark:prose-invert text-neutral-800 dark:text-neutral-200">
        <p>This is my personal site. It collects as little as it can.</p>
        <h3>Analytics</h3>
        <p>
          Vercel Web Analytics and Speed Insights count page views and measure
          load times. They set no cookies and do not identify you.
        </p>
        <h3>Google sign-in</h3>
        <p>
          One private page asks you to sign in with Google. Google then shares
          your name and email address with me. I keep them with the time of your
          visit in a private log, so I know who read the page. A cookie keeps
          you signed in. I do not use your data for anything else and do not
          share it.
        </p>
        <h3>Contact</h3>
        <p>
          To see or delete what I hold about you, write to{" "}
          <a href="mailto:jan@hecker.vc">jan@hecker.vc</a>.
        </p>
      </div>
    </section>
  );
}
