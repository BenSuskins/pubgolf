import type { Metadata } from "next";
import { BackLink } from "@/components/BackLink";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Terms and conditions for using Pub Golf. Read about user submissions, limitations of liability, and governing law.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsPage() {
  return (
    <main className="legal-page">
      <BackLink href="/" label="Home" />
      <article>
        <h1 className="font-display">Terms & Conditions</h1>
        <p className="text-sm text-[var(--color-text-secondary)]">
          <strong>Last Updated:</strong> June 1, 2025
        </p>

        <section className="space-y-2">
          <h2>1. Use of the Site</h2>
          <p>You agree not to:</p>
          <ul className="list-disc list-inside space-y-1 text-[var(--color-text-secondary)]">
            <li>Submit offensive or illegal names</li>
            <li>Attempt to disrupt or abuse the service</li>
          </ul>
          <p className="text-[var(--color-text-secondary)]">
            We reserve the right to remove content or restrict access at our
            discretion.
          </p>
        </section>

        <section className="space-y-2">
          <h2>2. User Submissions</h2>
          <p className="text-[var(--color-text-secondary)]">
            You retain ownership of the names you submit. By submitting a name,
            you grant us permission to display it publicly in games and
            scorecards.
          </p>
        </section>

        <section className="space-y-2">
          <h2>3. No Accounts or Login</h2>
          <p className="text-[var(--color-text-secondary)]">
            This site does not require or support user accounts. All data is
            ephemeral and public by design.
          </p>
        </section>

        <section className="space-y-2">
          <h2>4. Monetisation</h2>
          <p className="text-[var(--color-text-secondary)]">
            We may display ads or offer paid features in the future. Your
            continued use of the service implies acceptance of these practices.
          </p>
        </section>

        <section className="space-y-2">
          <h2>5. Limitation of Liability</h2>
          <p className="text-[var(--color-text-secondary)]">
            pubgolf.me is provided &quot;as is&quot;. We are not liable for
            damages or data loss resulting from the use of this site.
          </p>
        </section>

        <section className="space-y-2">
          <h2>6. Governing Law</h2>
          <p className="text-[var(--color-text-secondary)]">
            These terms are governed by the laws of the United Kingdom.
          </p>
        </section>
      </article>
    </main>
  );
}
