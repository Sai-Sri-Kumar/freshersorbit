import type { Metadata } from "next";
import Link from "next/link";
import { ContentSection, PublicContentPage } from "@/components/public-content-page";

export const metadata: Metadata = {
  title: "Terms & Conditions | FreshersOrbit",
  description:
    "Terms for using FreshersOrbit as an independent job discovery directory, including external links, verification and corrections.",
};

export default function TermsPage() {
  return (
    <PublicContentPage
      eyebrow="Terms"
      title="Terms & Conditions"
      introduction="Draft terms for using the FreshersOrbit job discovery website. These terms describe the current directory service and require owner review before publication."
    >
      <div role="note" className="rounded-lg border border-sand bg-sand-light/70 p-4 text-sm leading-relaxed text-charcoal-muted">
        Owner review is required before these terms are treated as final. FreshersOrbit is being developed as an independent platform; no registered company name or office address is stated here.
      </div>

      <ContentSection title="Using FreshersOrbit">
        <p>
          FreshersOrbit helps freshers and early-career professionals discover job opportunities. Listings may include role, eligibility, skills, location, deadlines and application details where available. Information is provided for discovery and may change or become unavailable.
        </p>
      </ContentSection>

      <ContentSection title="Verify details before applying">
        <p>
          Check the latest requirements, eligibility, deadlines and application instructions on the employer or authorized recruitment website before taking action. If listing information differs from the official source, follow the official source and treat the listing as potentially out of date.
        </p>
      </ContentSection>

      <ContentSection title="Applications and employment">
        <p>
          Applications are generally handled by external employers or recruitment websites. FreshersOrbit does not make hiring decisions and does not guarantee an interview, offer or employment. An opportunity appearing in the directory is not a promise of employment or a statement that an employer endorses FreshersOrbit.
        </p>
      </ContentSection>

      <ContentSection title="Acceptable use">
        <p>
          Use the website lawfully and in a way that does not disrupt its operation or attempt unauthorized access. Do not use listing information to mislead other users, impersonate an employer or present FreshersOrbit as the hiring organization.
        </p>
      </ContentSection>

      <ContentSection title="Third-party links">
        <p>
          Links may lead to employer or authorized recruitment websites operated by third parties. FreshersOrbit does not control their content, availability, application processes or privacy practices. A link is provided to help you reach the source and does not by itself imply a partnership or endorsement.
        </p>
      </ContentSection>

      <ContentSection title="Corrections and expired listings">
        <p>
          Listings can become inaccurate, close or expire after publication. FreshersOrbit may update or remove information when it is reviewed. The planned reporting address is <code className="break-all rounded bg-sand-light px-1.5 py-0.5 text-forest">jobs@freshersorbit.in</code>, but it is not active yet, so there is currently no working public correction channel. Contact details will be activated on the <Link href="/contact" className="font-medium text-forest underline underline-offset-2">Contact page</Link> after email hosting is configured.
        </p>
      </ContentSection>

      <ContentSection title="Changes to these terms">
        <p>
          These terms may be updated as the website and its services change. The owner should review the final text and add an effective date and active contact channel before launch.
        </p>
      </ContentSection>
    </PublicContentPage>
  );
}
