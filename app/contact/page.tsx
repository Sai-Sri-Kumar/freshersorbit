import type { Metadata } from "next";
import Link from "next/link";
import { ContentSection, PublicContentPage } from "@/components/public-content-page";

const title = "Contact FreshersOrbit | Support, Reports and Partnerships";
const description = "Contact FreshersOrbit for general questions, job listing corrections, suspicious listing reports, careers enquiries and partnerships.";

export const metadata: Metadata = {
  alternates: { canonical: "/contact" }, title, description,
  openGraph: { type: "website", siteName: "FreshersOrbit", locale: "en_IN", title, description, url: "/contact" },
  twitter: { card: "summary", title, description },
};

const emailCards = [
  { title: "General enquiries", address: "contact@freshersorbit.com", subject: "General enquiry", detail: "Questions about FreshersOrbit or the website." },
  { title: "Job listing issues and support", address: "support@freshersorbit.com", subject: "Job listing issue", detail: "Corrections, suspicious listings, privacy requests and complaints." },
  { title: "Careers-related enquiries", address: "careers@freshersorbit.com", subject: "Careers enquiry", detail: "Careers opportunities with FreshersOrbit. This address is not for applying to jobs listed on the platform." },
  { title: "Partnerships", address: "partnerships@freshersorbit.com", subject: "Partnership enquiry", detail: "Employer and partnership enquiries." },
];
const mailto = (address: string, subject: string) => `mailto:${address}?subject=${encodeURIComponent(subject)}`;

export default function ContactPage() {
  return (
    <PublicContentPage eyebrow="Get in touch" title="Contact FreshersOrbit" introduction="Have a question, spotted an issue with a listing or want to discuss a partnership? Choose the email address that best matches your enquiry.">
      <section aria-label="Contact email addresses" className="grid gap-4 sm:grid-cols-2">
        {emailCards.map((card) => (
          <article key={card.address} className="rounded-lg border border-sand bg-ivory/60 p-5">
            <h2 className="font-serif text-lg font-medium text-forest">{card.title}</h2>
            <p className="mt-2 text-sm text-charcoal-muted">{card.detail}</p>
            <a className="mt-4 inline-block break-all font-medium text-forest underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest" href={mailto(card.address, card.subject)}>{card.address}</a>
          </article>
        ))}
      </section>
      <ContentSection title="Report a suspicious listing">
        <div id="report-a-listing" className="scroll-mt-24 space-y-3">
          <p>If a listing appears inaccurate or suspicious, email <a className="font-medium text-forest underline underline-offset-2" href={mailto("support@freshersorbit.com", "Suspicious listing")}>support@freshersorbit.com</a>. Include the FreshersOrbit listing URL, job title and employer, application URL if relevant, and a short explanation.</p>
          <p className="rounded-lg border border-sand bg-sand-light/60 p-4 text-charcoal">Never send passwords, one-time passcodes (OTPs), bank details or identity documents that are not needed to explain the report. If you have experienced financial cyber fraud in India, contact the national helpline at <a className="font-semibold text-forest underline underline-offset-2" href="tel:1930">1930</a> or report it at <a className="font-semibold text-forest underline underline-offset-2" href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">cybercrime.gov.in</a>.</p>
        </div>
      </ContentSection>
      <ContentSection title="Privacy requests and complaints">
        <p>Send privacy requests to <a className="font-medium text-forest underline underline-offset-2" href={mailto("support@freshersorbit.com", "Privacy request")}>support@freshersorbit.com</a>. For a complaint or grievance, email the same address with the subject <a className="font-medium text-forest underline underline-offset-2" href={mailto("support@freshersorbit.com", "Grievance")}>Grievance</a>.</p>
        <p>For general questions, write to <a className="font-medium text-forest underline underline-offset-2" href={mailto("contact@freshersorbit.com", "General enquiry")}>contact@freshersorbit.com</a>.</p>
      </ContentSection>
      <p className="text-xs text-charcoal-muted">FreshersOrbit is independently operated. Job applications are handled through the external employer or recruitment website linked from each listing.</p>
      <p className="text-xs text-charcoal-muted">See our <Link className="font-medium text-forest underline underline-offset-2" href="/privacy-policy">Privacy Policy</Link> and <Link className="font-medium text-forest underline underline-offset-2" href="/terms-and-conditions">Terms and Conditions</Link>.</p>
    </PublicContentPage>
  );
}
