import type { Metadata } from "next";
import Link from "next/link";
import { ContentSection, PublicContentPage } from "@/components/public-content-page";

export const metadata: Metadata = {
  title: "Privacy Policy | FreshersOrbit",
  description:
    "Read how the current FreshersOrbit website handles public job listings, admin authentication, external links and privacy-related requests.",
};

export default function PrivacyPage() {
  return (
    <PublicContentPage
      eyebrow="Privacy"
      title="Privacy Policy"
      introduction="Draft for owner review. This summary reflects the current website code and identifies service details that must be confirmed before publication."
    >
      <div role="note" className="rounded-lg border border-sand bg-sand-light/70 p-4 text-sm leading-relaxed text-charcoal-muted">
        This policy is not final. Before launch, the platform owner must confirm the data controller, service-provider settings, technical log retention and the active privacy contact channel.
      </div>

      <ContentSection title="Information handled by the website">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong className="text-charcoal">Job listing information:</strong> the public directory reads job details from Supabase, such as title, employer, description, eligibility, location, skills, compensation and application links when available.</li>
          <li><strong className="text-charcoal">Search and filters:</strong> search text and selected filters are held in page state in the browser to filter the listings. The current code does not submit those terms to a separate search service.</li>
          <li><strong className="text-charcoal">Admin authentication:</strong> Supabase authentication is used for the private admin area. Supabase SSR helpers manage the admin session; the public site does not provide visitor registration or public user accounts.</li>
          <li><strong className="text-charcoal">Technical request data:</strong> when a page or Supabase endpoint is requested, the hosting and database providers may process request metadata. The exact logs, regions and retention settings depend on the owner’s provider configuration and need confirmation.</li>
        </ul>
      </ContentSection>

      <ContentSection title="Cookies and storage">
        <p>
          The code uses Supabase SSR session cookies for admin authentication. No analytics or advertising cookie integration was found in the current codebase. Supabase client storage behavior and any hosting-provider cookies should be checked in the deployed environment before this policy is finalized.
        </p>
      </ContentSection>

      <ContentSection title="Analytics, advertising and fonts">
        <p>
          No analytics SDK, advertising integration or AdSense code was found in the current application. The site uses Next.js font integration for Inter and Newsreader; fonts are fetched during the build and served with the application rather than loaded through a visitor-facing analytics script.
        </p>
      </ContentSection>

      <ContentSection title="External application websites">
        <p>
          Job links may take you to an employer or authorized recruitment website. Those websites operate independently and may collect information when you visit or apply. Review the destination’s privacy information before submitting application details; FreshersOrbit does not control that processing.
        </p>
      </ContentSection>

      <ContentSection title="Retention and requests">
        <p>
          The public website has no contact form or visitor account workflow. Supabase and hosting logs, admin account records and their retention periods depend on provider and owner settings that are not established by the application code. The owner must set and document those periods and a process for handling privacy requests before publication.
        </p>
        <p>
          The planned privacy address is <code className="break-all rounded bg-sand-light px-1.5 py-0.5 text-forest">privacy@freshersorbit.in</code>, but it is not active. See the <Link href="/contact" className="font-medium text-forest underline underline-offset-2">Contact page</Link> for the pending-contact notice.
        </p>
      </ContentSection>

      <ContentSection title="Owner confirmations required">
        <ul className="list-disc space-y-2 pl-5">
          <li>Confirm the person or organization responsible for the platform and the applicable legal contact details.</li>
          <li>Confirm Supabase and hosting locations, access controls, logs and retention settings.</li>
          <li>Check cookies and browser storage in the deployed environment, including admin sign-in behavior.</li>
          <li>Activate and verify the planned privacy mailbox before accepting privacy requests.</li>
        </ul>
      </ContentSection>
    </PublicContentPage>
  );
}
