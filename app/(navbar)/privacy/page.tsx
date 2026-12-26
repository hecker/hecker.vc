import type { Metadata } from "next";
import Page, { Prose } from "components/page";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What this site collects and why.",
};

export default function PrivacyPage() {
  return (
    <Page title="Privacy">
      <Prose>
        <p>This is my personal site. It collects as little as it can.</p>
        <h3>Analytics</h3>
        <p>
          Vercel Web Analytics and Speed Insights count page views and measure
          load times. They set no cookies and do not identify you.
        </p>
        <h3>Comments</h3>
        <p>
          If you leave a comment on a blog post, I store the name and text you
          enter, the time, and a hash of your IP address to block spam. Approved
          comments appear under the post with your name and the date.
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
      </Prose>
    </Page>
  );
}
