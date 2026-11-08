import type { Metadata } from "next";
import { ContentSection, PublicContentPage } from "@/components/public-content-page";

export const metadata: Metadata = {
  title: "About Us | FreshersOrbit",
  description:
    "Learn how FreshersOrbit helps freshers and early-career professionals discover job opportunities and apply through employer websites.",
};

export default function AboutPage() {
  return (
    <PublicContentPage
      eyebrow="About FreshersOrbit"
      title="A clearer way to discover early-career opportunities"
      introduction="FreshersOrbit is an independent job discovery platform being developed to help freshers and early-career professionals in India find relevant openings."
    >
      <ContentSection title="What we do">
        <p>
          We organize job opportunities so candidates can review the information available for a role in one place. A listing may include eligibility, skills, location, compensation and application details when those details have been provided.
        </p>
        <p>
          FreshersOrbit is a discovery service. We are not the employer, and applications are generally completed on the original employer or an authorized recruitment website.
        </p>
      </ContentSection>

      <ContentSection title="How it works">
        <ol className="space-y-4">
          <li className="flex gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sage-soft text-xs font-semibold text-forest" aria-hidden="true">1</span>
            <span>Browse the opportunities currently available in the directory.</span>
          </li>
          <li className="flex gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sage-soft text-xs font-semibold text-forest" aria-hidden="true">2</span>
            <span>Review the listing details, including eligibility, skills, location and deadline where provided.</span>
          </li>
          <li className="flex gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sage-soft text-xs font-semibold text-forest" aria-hidden="true">3</span>
            <span>Follow the application link to the employer or authorized recruitment website and confirm the current requirements there.</span>
          </li>
        </ol>
      </ContentSection>

      <ContentSection title="Independent by design">
        <p>
          FreshersOrbit is an independent platform. A listing in the directory does not by itself mean that an employer sponsors, endorses or partners with FreshersOrbit. The employer or recruitment website controls its own application process and final hiring decisions.
        </p>
      </ContentSection>
    </PublicContentPage>
  );
}
