import type { Metadata } from "next";
import Link from "next/link";
import { ContentSection, PublicContentPage } from "@/components/public-content-page";

const title = "Privacy Policy | FreshersOrbit";
const description = "Learn how FreshersOrbit handles personal information, website activity, email enquiries, service providers and privacy requests.";
const updated = "16 November 2026";
const providerLinks = [["Supabase", "https://supabase.com/privacy"], ["Vercel", "https://vercel.com/legal/privacy-policy"], ["Cloudflare", "https://www.cloudflare.com/privacypolicy/"], ["Google", "https://policies.google.com/privacy"]] as const;

export const metadata: Metadata = {
  alternates: { canonical: "/privacy-policy" }, title, description,
  openGraph: { type: "website", siteName: "FreshersOrbit", locale: "en_IN", title, description, url: "/privacy-policy" },
  twitter: { card: "summary", title, description },
};
function Email({ address, subject }: { address: string; subject: string }) {
  return <a className="break-all font-medium text-forest underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest" href={`mailto:${address}?subject=${encodeURIComponent(subject)}`}>{address}</a>;
}

export default function PrivacyPolicyPage() {
  return (
    <PublicContentPage eyebrow="Your information" title="Privacy Policy" introduction="This policy explains how FreshersOrbit handles information connected with the website and email enquiries.">
      <p className="-mt-5 text-xs font-medium text-charcoal-muted">Last updated: {updated}</p>
      <ContentSection title="1. Introduction"><p>FreshersOrbit is an independently operated job discovery platform. This policy describes information handled through this website and when you email us. Employer and recruitment websites linked from listings have their own privacy practices; review their policies before applying.</p></ContentSection>
      <ContentSection title="2. Information we handle">
        <div className="overflow-x-auto rounded-lg border border-sand"><table className="w-full min-w-[620px] border-collapse text-left text-sm">
          <thead className="bg-ivory text-charcoal"><tr><th scope="col" className="p-3 font-semibold">Information</th><th scope="col" className="p-3 font-semibold">How it is received</th><th scope="col" className="p-3 font-semibold">Purpose</th></tr></thead>
          <tbody className="divide-y divide-sand text-charcoal-muted">
            <tr><td className="p-3">Email address, name if provided, message and attachments</td><td className="p-3">Emails sent to FreshersOrbit</td><td className="p-3">Responding to enquiries and handling reports</td></tr>
            <tr><td className="p-3">Search terms and filters</td><td className="p-3">Public website search and filter requests</td><td className="p-3">Finding relevant job listings</td></tr>
            <tr><td className="p-3">Technical information such as IP address, browser or device details, requested pages and timestamps</td><td className="p-3">Website and infrastructure providers, depending on their services and settings</td><td className="p-3">Delivering, maintaining and securing the website</td></tr>
            <tr><td className="p-3">Administrator authentication information</td><td className="p-3">Administrator sign-in</td><td className="p-3">Protecting the private administration area</td></tr>
          </tbody>
        </table></div><p>Not every provider necessarily collects every type of technical information listed above.</p>
      </ContentSection>
      <ContentSection title="3. How we use information"><p>Information may be used to respond to enquiries, review and correct job listings, operate and maintain the website, secure the administrator area, prevent misuse and address lawful requests.</p></ContentSection>
      <ContentSection title="4. Search and website activity"><p>Search terms and filters may appear in URL query parameters and are sent to Supabase to retrieve matching job listings. These parameters may also appear in your browser history and in technical logs maintained by service providers.</p></ContentSection>
      <ContentSection title="5. Database and authentication"><p>Supabase provides the job database and administrator authentication. Public visitors do not need to create an account to browse listings.</p></ContentSection>
      <ContentSection title="6. Hosting, domain and email providers">
        <p>Vercel is the planned website hosting provider; the site is not yet deployed. Cloudflare provides DNS and email routing. Google Gmail receives messages forwarded from FreshersOrbit’s professional email addresses. Supabase provides database and authentication services.</p>
        <ul className="list-disc space-y-1 pl-5">{providerLinks.map(([name, url]) => <li key={name}><a className="font-medium text-forest underline underline-offset-2" href={url} target="_blank" rel="noreferrer">{name} privacy information</a></li>)}</ul>
      </ContentSection>
      <ContentSection title="7. External application websites"><p>Applications are completed on external employer or recruitment websites. Information submitted there is handled by those websites, not by FreshersOrbit.</p></ContentSection>
      <ContentSection title="8. Cookies and browser storage"><p>Supabase authentication may use cookies or browser storage to maintain administrator sessions. You can manage cookies and storage through your browser settings. Provider behavior may vary with configuration.</p></ContentSection>
      <ContentSection title="9. Analytics and advertising"><p>Google Analytics, advertising pixels and advertising integrations are not currently implemented. Cloudflare Web Analytics is planned but not yet enabled. This policy will be updated if analytics is introduced.</p></ContentSection>
      <ContentSection title="10. Sharing of information"><p>Information may be handled by infrastructure and email providers to operate the website and communications, or disclosed when required by law. FreshersOrbit does not sell personal information.</p></ContentSection>
      <ContentSection title="11. Data retention"><p>FreshersOrbit does not publish a fixed data-retention period. Retention may vary according to the purpose, the nature of the information and the relevant service providers.</p></ContentSection>
      <ContentSection title="12. Security"><p>Access controls are used for the administrator area, and two-step verification is enabled on key service accounts. These measures do not guarantee complete security; no online system can be guaranteed completely secure.</p></ContentSection>
      <ContentSection title="13. Privacy requests and complaints"><p>You may request access to, correction of or deletion of information where applicable by emailing <Email address="support@freshersorbit.com" subject="Privacy request" />. We may need to confirm your identity before handling a request.</p></ContentSection>
      <ContentSection title="14. Children’s privacy"><p>FreshersOrbit is intended for people seeking early-career opportunities and is not specifically directed at children. If you are under 18, involve a parent or guardian when contacting the platform.</p></ContentSection>
      <ContentSection title="15. Policy updates"><p>This policy may be updated as the website or its practices change. The latest update date will appear at the top of this page.</p></ContentSection>
      <ContentSection title="16. Contact"><p>For privacy requests and complaints, contact <Email address="support@freshersorbit.com" subject="Privacy request" />. For general questions, email <Email address="contact@freshersorbit.com" subject="General enquiry" />.</p></ContentSection>
      <p className="text-xs text-charcoal-muted">See also our <Link className="font-medium text-forest underline underline-offset-2" href="/terms-and-conditions">Terms and Conditions</Link>.</p>
    </PublicContentPage>
  );
}
