import type { Metadata } from "next";
import Link from "next/link";
import { ContentSection, PublicContentPage } from "@/components/public-content-page";

const title = "Terms and Conditions | FreshersOrbit";
const description = "Read the terms for using FreshersOrbit, including job listings, external application links, user responsibilities and platform limitations.";
const updated = "16 November 2026";

export const metadata: Metadata = {
  alternates: { canonical: "/terms-and-conditions" }, title, description,
  openGraph: { type: "website", siteName: "FreshersOrbit", locale: "en_IN", title, description, url: "/terms-and-conditions" },
  twitter: { card: "summary", title, description },
};
function Email({ address, subject }: { address: string; subject: string }) {
  return <a className="break-all font-medium text-forest underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest" href={`mailto:${address}?subject=${encodeURIComponent(subject)}`}>{address}</a>;
}

export default function TermsAndConditionsPage() {
  return (
    <PublicContentPage eyebrow="Using this website" title="Terms and Conditions" introduction="These terms explain how FreshersOrbit’s job discovery website may be used.">
      <p className="-mt-5 text-xs font-medium text-charcoal-muted">Last updated: {updated}</p>
      <ContentSection title="1. About these Terms"><p>These Terms set out the conditions governing access to and use of freshersorbit.com. Read them alongside our <Link className="font-medium text-forest underline underline-offset-2" href="/privacy-policy">Privacy Policy</Link>.</p></ContentSection>
      <ContentSection title="2. What FreshersOrbit does"><p>FreshersOrbit is an independently operated job discovery platform for freshers and early-career candidates. We help visitors find job information and links to application sources.</p></ContentSection>
      <ContentSection title="3. Free access"><p>Browsing job listings on FreshersOrbit is free. These Terms do not introduce paid plans or subscriptions.</p></ContentSection>
      <ContentSection title="4. Job listings and accuracy"><p>Listings are manually added and managed. Information may change or become outdated. Check the employer’s official application page for current requirements, deadlines and instructions.</p></ContentSection>
      <ContentSection title="5. Applications and hiring"><p>Applications generally take place on external employer or recruitment platforms. FreshersOrbit is not the employer, recruiter or application processor for listed vacancies and does not make hiring decisions.</p></ContentSection>
      <ContentSection title="6. No employment guarantee"><p>A listing does not guarantee an interview, offer, selection, salary or employment.</p></ContentSection>
      <ContentSection title="7. External links"><p>External websites are operated independently and have their own terms and privacy policies. FreshersOrbit does not control their content or availability.</p></ContentSection>
      <ContentSection title="8. Your responsibilities"><ul className="list-disc space-y-1 pl-5"><li>Check employer and application details before applying.</li><li>Provide accurate information directly to employers.</li><li>Protect your passwords, one-time passcodes and financial information.</li><li>Use the website lawfully.</li></ul></ContentSection>
      <ContentSection title="9. Prohibited use"><p>Do not impersonate another person or employer, commit fraud, attempt unauthorized access, engage in malicious activity, send abusive messages or use harmful automated scraping.</p></ContentSection>
      <ContentSection title="10. Suspicious listings and fraud"><p>Never pay money to obtain a job through FreshersOrbit. Report suspicious listings to <Email address="support@freshersorbit.com" subject="Suspicious listing" />.</p></ContentSection>
      <ContentSection title="11. Intellectual property"><p>FreshersOrbit’s branding, design and original content belong to FreshersOrbit or their respective owners. Employer names and trademarks remain the property of their owners.</p></ContentSection>
      <ContentSection title="12. Website availability and changes"><p>Listings and website features may change or become unavailable. FreshersOrbit may update or remove listing information as it is reviewed.</p></ContentSection>
      <ContentSection title="13. Liability"><p>FreshersOrbit does not guarantee the accuracy of third-party listing information or the availability of external websites. This does not limit rights or liabilities that cannot legally be excluded.</p></ContentSection>
      <ContentSection title="14. Privacy"><p>Your use of the website is also covered by the <Link className="font-medium text-forest underline underline-offset-2" href="/privacy-policy">Privacy Policy</Link>.</p></ContentSection>
      <ContentSection title="15. Governing law"><p>These Terms are governed by the laws of India, subject to applicable law and the jurisdiction of competent courts.</p></ContentSection>
      <ContentSection title="16. Changes and contact"><p>These Terms may be updated as FreshersOrbit changes. Send general questions to <Email address="contact@freshersorbit.com" subject="General enquiry" /> and complaints to <Email address="support@freshersorbit.com" subject="Grievance" />.</p></ContentSection>
    </PublicContentPage>
  );
}
